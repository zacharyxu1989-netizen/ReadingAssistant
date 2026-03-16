import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Book, AIBookParseResponse } from '../types';
import { GRADIENTS, getRandomGradient } from '../constants';
import { X, Wand2, Loader } from 'lucide-react';

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (book: Book) => void;
}

const STATUS_OPTIONS = [
  { value: 'toread', label: 'To Read' },
  { value: 'reading', label: 'Reading' },
  { value: 'read', label: 'Finished' },
  { value: 'abandoned', label: 'Abandoned' },
] as const;

const AddBookModal: React.FC<AddBookModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'toread' | 'reading' | 'read' | 'abandoned'>('toread');
  const [coverStyle, setCoverStyle] = useState(getRandomGradient());
  const [totalPages, setTotalPages] = useState('');
  const [isAutofilling, setIsAutofilling] = useState(false);
  const [autofillError, setAutofillError] = useState('');

  if (!isOpen) return null;

  const handleAutofill = async () => {
    if (!title.trim()) return;
    setIsAutofilling(true);
    setAutofillError('');
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const prompt = `Given the book titled "${title}"${author ? ` by ${author}` : ''}, provide a JSON response with these fields:
{
  "title": "exact book title",
  "author": "author full name",
  "description": "2-3 sentence description",
  "publisher": "publisher name",
  "publishedDate": "year",
  "totalPages": number,
  "suggestedColor": "one of: rose, blue, amber, emerald, violet, slate",
  "genre": "genre"
}
Respond with only valid JSON, no markdown.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: prompt,
      });

      const text = response.text ?? '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');

      const data: AIBookParseResponse = JSON.parse(jsonMatch[0]);

      setTitle(data.title || title);
      setAuthor(data.author || author);
      setDescription(data.description || '');
      if (data.totalPages) setTotalPages(String(data.totalPages));

      // Pick gradient based on suggested color
      const colorMap: Record<string, string> = {
        rose: 'from-rose-100 to-teal-100',
        blue: 'from-blue-100 to-indigo-100',
        amber: 'from-amber-100 to-orange-100',
        emerald: 'from-emerald-100 to-cyan-100',
        violet: 'from-violet-100 to-fuchsia-100',
        slate: 'from-slate-100 to-zinc-200',
      };
      const suggested = (data.suggestedColor || '').toLowerCase();
      setCoverStyle(colorMap[suggested] || getRandomGradient());
    } catch (err) {
      setAutofillError('Could not autofill. Please fill in manually.');
    } finally {
      setIsAutofilling(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) return;

    const newBook: Book = {
      id: Date.now().toString(),
      title: title.trim(),
      author: author.trim(),
      description: description.trim(),
      status,
      coverStyle,
      rating: 0,
      notes: [],
      addedAt: Date.now(),
      totalPages: parseInt(totalPages) || 0,
      currentPage: 0,
    };
    onAdd(newBook);
    handleClose();
  };

  const handleClose = () => {
    setTitle('');
    setAuthor('');
    setDescription('');
    setStatus('toread');
    setCoverStyle(getRandomGradient());
    setTotalPages('');
    setAutofillError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="font-bold text-slate-900 text-lg">Add New Book</h2>
          <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Title + Autofill */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Title <span className="text-red-400">*</span></label>
            <div className="flex gap-2">
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Book title"
                required
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAutofill}
                disabled={!title.trim() || isAutofilling}
                className="flex items-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAutofilling ? <Loader size={14} className="animate-spin" /> : <Wand2 size={14} />}
                <span>Autofill</span>
              </button>
            </div>
            {autofillError && <p className="text-xs text-red-500 mt-1">{autofillError}</p>}
          </div>

          {/* Author */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Author <span className="text-red-400">*</span></label>
            <input
              type="text"
              value={author}
              onChange={e => setAuthor(e.target.value)}
              placeholder="Author name"
              required
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Brief description..."
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Status + Pages */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as typeof status)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
              >
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Total Pages</label>
              <input
                type="number"
                value={totalPages}
                onChange={e => setTotalPages(e.target.value)}
                placeholder="0"
                min="0"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Cover color picker */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Cover Style</label>
            <div className="flex gap-2 flex-wrap">
              {GRADIENTS.map(gradient => (
                <button
                  key={gradient}
                  type="button"
                  onClick={() => setCoverStyle(gradient)}
                  className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gradient} border-2 transition-all ${coverStyle === gradient ? 'border-indigo-500 scale-110' : 'border-transparent'}`}
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium text-sm hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm transition-colors"
            >
              Add Book
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddBookModal;
