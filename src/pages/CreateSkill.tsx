import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp, writeBatch, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../hooks/useAuth';
import JSZip from 'jszip';
import { UploadCloud, FilePlus, Wand2, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { useTranslation } from 'react-i18next';

export default function CreateSkill() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [installCommand, setInstallCommand] = useState('');
  const [files, setFiles] = useState<{ path: string; content: string; language: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiLogs, setAiLogs] = useState<string[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  if (!isAdmin) {
    return <div className="text-center py-20 text-red-500">{t('access_denied')}</div>;
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files;
    if (!uploadedFiles) return;

    const newFiles = [];
    for (let i = 0; i < uploadedFiles.length; i++) {
      const file = uploadedFiles[i];
      const content = await file.text();
      newFiles.push({
        path: file.webkitRelativePath || file.name,
        content,
        language: getLanguageFromExtension(file.name)
      });
    }
    setFiles(prev => [...prev, ...newFiles]);
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const zip = new JSZip();
      const contents = await zip.loadAsync(file);
      const newFiles: { path: string; content: string; language: string }[] = [];

      for (const [path, zipEntry] of Object.entries(contents.files)) {
        if (!zipEntry.dir) {
          const content = await zipEntry.async('text');
          newFiles.push({
            path,
            content,
            language: getLanguageFromExtension(path)
          });
        }
      }
      setFiles(prev => [...prev, ...newFiles]);
    } catch (err) {
      setError(t('zip_error'));
      console.error(err);
    }
  };

  const getLanguageFromExtension = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'js': case 'jsx': return 'javascript';
      case 'ts': case 'tsx': return 'typescript';
      case 'py': return 'python';
      case 'md': return 'markdown';
      case 'json': return 'json';
      case 'html': return 'html';
      case 'css': return 'css';
      default: return 'text';
    }
  };

  const generateWithAI = async () => {
    if (!aiPrompt) return;
    setAiGenerating(true);
    setAiLogs([t('ai_req_sent')]);
    setError('');

    try {
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY });
      
      setAiLogs(prev => [...prev, t('ai_generating')]);
      
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: `Create a coding skill based on this prompt: "${aiPrompt}".
        Return ONLY a JSON object with this exact structure:
        {
          "name": "Skill Name",
          "description": "Detailed markdown description of what it does and how it works",
          "tags": ["tag1", "tag2"],
          "installCommand": "npm install or pip install etc",
          "files": [
            { "path": "filename.ext", "content": "file content here", "language": "language name" }
          ]
        }`,
        config: {
          responseMimeType: "application/json"
        }
      });

      setAiLogs(prev => [...prev, t('ai_res_recv')]);
      
      const result = JSON.parse(response.text || '{}');
      
      setName(result.name || '');
      setDescription(result.description || '');
      setTags((result.tags || []).join(', '));
      setInstallCommand(result.installCommand || '');
      setFiles(result.files || []);
      
      setAiLogs(prev => [...prev, t('ai_complete')]);
    } catch (err) {
      console.error("AI Generation Error:", err);
      setError(t('ai_error'));
      setAiLogs(prev => [...prev, t('ai_error')]);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !description) {
      setError(t('req_fields'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. Create Skill Document
      const skillData = {
        name,
        description,
        tags: tags.split(',').map(t => t.trim()).filter(Boolean),
        coverImage,
        installCommand,
        ownerId: user?.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const skillRef = await addDoc(collection(db, 'skills'), skillData);

      // 2. Create File Documents in Subcollection using Batch
      const batch = writeBatch(db);
      files.forEach(file => {
        const fileRef = doc(collection(db, 'skills', skillRef.id, 'files'));
        batch.set(fileRef, {
          path: file.path,
          content: file.content,
          language: file.language,
          createdAt: serverTimestamp()
        });
      });

      await batch.commit();
      navigate('/admin');
    } catch (err) {
      console.error("Error creating skill:", err);
      setError(t('create_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-3xl font-bold text-slate-900 mb-8">{t('create_new_skill')}</h1>

        {/* AI Generation Section */}
        <div className="mb-10 bg-indigo-50 p-6 rounded-xl border border-indigo-100">
          <h2 className="text-lg font-semibold text-indigo-900 mb-4 flex items-center gap-2">
            <Wand2 className="w-5 h-5" />
            {t('ai_generate')}
          </h2>
          <div className="flex gap-4">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder={t('ai_prompt_placeholder')}
              className="flex-1 px-4 py-2 rounded-lg border border-indigo-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              disabled={aiGenerating}
            />
            <button
              onClick={generateWithAI}
              disabled={aiGenerating || !aiPrompt}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {aiGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
              {t('generate_btn')}
            </button>
          </div>
          
          {aiLogs.length > 0 && (
            <div className="mt-4 bg-slate-900 text-emerald-400 p-4 rounded-lg font-mono text-sm h-32 overflow-y-auto">
              {aiLogs.map((log, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-slate-500">{'>'}</span> {log}
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('name')} *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('tags_csv')}</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="react, nodejs, python"
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('description')} *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('cover_image')}</label>
              <input
                type="url"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('install_cmd')}</label>
              <input
                type="text"
                value={installCommand}
                onChange={(e) => setInstallCommand(e.target.value)}
                placeholder="npm install..."
                className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono text-sm"
              />
            </div>
          </div>

          {/* File Upload Section */}
          <div className="border-t border-slate-200 pt-6 mt-8">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">{t('source_files')}</h3>
            
            <div className="flex gap-4 mb-6">
              <input
                type="file"
                multiple
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <FilePlus className="w-4 h-4" />
                {t('upload_files')}
              </button>

              <input
                type="file"
                accept=".zip"
                ref={zipInputRef}
                onChange={handleZipUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => zipInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                {t('upload_zip')}
              </button>
            </div>

            {files.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 max-h-60 overflow-y-auto">
                <ul className="space-y-2">
                  {files.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-slate-600 bg-white p-2 rounded border border-slate-100">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span className="font-mono">{f.path}</span>
                      <span className="text-xs text-slate-400 ml-auto">{f.language}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="pt-6">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              {loading ? t('saving') : t('save_skill')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
