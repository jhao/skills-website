import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc, collection, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Skill, SkillFile } from '../types';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FileCode, Folder, Terminal, Copy, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function SkillDetail() {
  const { id } = useParams<{ id: string }>();
  const [skill, setSkill] = useState<Skill | null>(null);
  const [files, setFiles] = useState<SkillFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<SkillFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    if (!id) return;

    const fetchSkill = async () => {
      try {
        const docRef = doc(db, 'skills', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setSkill({ id: docSnap.id, ...docSnap.data() } as Skill);
          
          const filesRef = collection(db, 'skills', id, 'files');
          const q = query(filesRef, orderBy('path'));
          const filesSnap = await getDocs(q);
          
          const filesData = filesSnap.docs.map(d => ({ id: d.id, ...d.data() })) as SkillFile[];
          setFiles(filesData);
          if (filesData.length > 0) {
            setSelectedFile(filesData[0]);
          }
        }
      } catch (error) {
        console.error("Error fetching skill:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSkill();
  }, [id]);

  const copyCommand = () => {
    if (skill?.installCommand) {
      navigator.clipboard.writeText(skill.installCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div></div>;
  }

  if (!skill) {
    return <div className="text-center py-20">{t('skill_not_found')}</div>;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-8 items-start">
        {skill.coverImage && (
          <div className="w-full md:w-64 h-48 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
            <img src={skill.coverImage} alt={skill.name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="flex-1">
          <div className="flex gap-2 mb-4 flex-wrap">
            {skill.tags?.map(tag => (
              <span key={tag} className="px-3 py-1 bg-indigo-50 text-indigo-600 text-xs font-semibold rounded-full">
                {tag}
              </span>
            ))}
          </div>
          <h1 className="text-4xl font-extrabold text-slate-900 mb-4">{skill.name}</h1>
          
          {skill.installCommand && (
            <div className="mt-6 bg-slate-900 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-emerald-400 font-mono text-sm">
                  <Terminal className="w-4 h-4" />
                  <span>{skill.installCommand}</span>
                </div>
                <button 
                  onClick={copyCommand}
                  className="text-slate-400 hover:text-white transition-colors"
                  title={t('copy_command')}
                >
                  {copied ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
              <div className="text-xs text-slate-400 border-t border-slate-800 pt-3 mt-1">
                <p><strong>{t('how_to_test')}</strong></p>
                <ol className="list-decimal list-inside mt-1 space-y-1">
                  <li>{t('test_step_1')}</li>
                  <li>{t('test_step_2')}</li>
                  <li>{t('test_step_3')}</li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Description */}
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold mb-4 border-b border-slate-100 pb-2">{t('description')}</h2>
            <div className="prose prose-slate prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {skill.description}
              </ReactMarkdown>
            </div>
          </div>
        </div>

        {/* File Explorer & Code Viewer */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[800px]">
          <div className="border-b border-slate-200 bg-slate-50 p-4 flex items-center gap-2">
            <Folder className="w-5 h-5 text-slate-400" />
            <h2 className="font-bold text-slate-700">{t('source_files')}</h2>
          </div>
          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <div className="w-64 border-r border-slate-200 bg-slate-50 overflow-y-auto p-2">
              {files.map(file => (
                <button
                  key={file.id}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${
                    selectedFile?.id === file.id 
                      ? 'bg-indigo-100 text-indigo-700 font-medium' 
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <FileCode className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{file.path}</span>
                </button>
              ))}
            </div>
            {/* Editor */}
            <div className="flex-1 overflow-auto bg-[#1E1E1E]">
              {selectedFile ? (
                <div className="h-full flex flex-col">
                  <div className="bg-[#2D2D2D] text-slate-300 text-xs px-4 py-2 flex justify-between items-center border-b border-[#404040]">
                    <span>{selectedFile.path}</span>
                    <span>{selectedFile.language || 'text'}</span>
                  </div>
                  <div className="flex-1 overflow-auto">
                    <SyntaxHighlighter
                      language={selectedFile.language || 'javascript'}
                      style={vscDarkPlus}
                      customStyle={{ margin: 0, padding: '1rem', background: 'transparent', fontSize: '14px' }}
                      showLineNumbers
                    >
                      {selectedFile.content}
                    </SyntaxHighlighter>
                  </div>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500">
                  {t('select_file')}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
