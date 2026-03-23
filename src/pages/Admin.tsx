import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, deleteDoc, doc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Skill } from '../types';
import { useAuth } from '../hooks/useAuth';
import { Link } from 'react-router-dom';
import { Trash2, Edit, Eye, PlusCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Admin() {
  const { isAdmin } = useAuth();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    if (!isAdmin) return;

    const q = query(collection(db, 'skills'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const skillsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Skill[];
      setSkills(skillsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching skills:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isAdmin]);

  const handleDelete = async (id: string) => {
    if (window.confirm(t('confirm_delete'))) {
      try {
        // Delete subcollection files first
        const filesRef = collection(db, 'skills', id, 'files');
        const filesSnap = await getDocs(filesRef);
        
        const deletePromises = filesSnap.docs.map(d => deleteDoc(d.ref));
        await Promise.all(deletePromises);

        // Delete main document
        await deleteDoc(doc(db, 'skills', id));
      } catch (error) {
        console.error("Error deleting skill:", error);
        alert(t('delete_error'));
      }
    }
  };

  if (!isAdmin) {
    return <div className="text-center py-20 text-red-500">{t('access_denied')}</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900">{t('admin_dashboard')}</h1>
        <Link 
          to="/create"
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          {t('create_skill')}
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : skills.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            {t('no_skills')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm">
                  <th className="p-4 font-semibold">{t('name')}</th>
                  <th className="p-4 font-semibold">{t('tags_csv')}</th>
                  <th className="p-4 font-semibold">{t('created')}</th>
                  <th className="p-4 font-semibold text-right">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {skills.map((skill) => (
                  <tr key={skill.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-slate-900">{skill.name}</div>
                      <div className="text-xs text-slate-500 truncate max-w-xs">{skill.description}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-1 flex-wrap">
                        {skill.tags?.slice(0, 3).map(tag => (
                          <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded">
                            {tag}
                          </span>
                        ))}
                        {skill.tags && skill.tags.length > 3 && (
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded">...</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-500">
                      {skill.createdAt?.toDate ? new Date(skill.createdAt.toDate()).toLocaleDateString() : ''}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link 
                          to={`/skill/${skill.id}`}
                          className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"
                          title={t('view_details')}
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button 
                          className="p-2 text-slate-400 hover:text-amber-600 transition-colors"
                          title="Edit (Not implemented yet)"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(skill.id)}
                          className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                          title={t('delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
