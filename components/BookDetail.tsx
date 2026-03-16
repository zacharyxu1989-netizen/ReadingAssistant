import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Book, Note, ReadingStatus } from '../types';
import { STATUS_CONFIG } from '../constants';
import { ArrowLeft, Star, Plus, Trash2, Send, Loader, MessageSquare, BookOpen, Tag, X } from 'lucide-react';

interface BookDetailProps {
  book: Book;
  onBack: () => void;
  onUpdate: (book: Book) => void;
  onDelete: (id: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  /** Plain text content of this message */
  content: string;
}

type NoteType = Note['type'];

const NOTE_TYPE_OPTIONS: { value: NoteType; label: string }[] = [
  { value: 'quote', label: 'Quote' },
  { value: 'thought', label: 'Thought' },
  { value: 'summary', label: 'Summary' },
];

const BookDetail: React.FC<BookDetailProps> = ({ book, onBack, onUpdate, onDelete }) => {
  const [activeTab, setActiveTab] = useState<'notes' | 'chat'>('notes');

  // Notes state
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [noteType, setNoteType] = useState<NoteType>('thought');
  const [notePageNumber, setNotePageNumber] = useState('');
  const [noteTags, setNoteTags] = useState('');

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // ─── Notes ────────────────────────────────────────────────────────────────

  const handleAddNote = () => {
    if (!noteContent.trim()) return;
    const tags = noteTags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const newNote: Note = {
      id: Date.now().toString(),
      content: noteContent.trim(),
      type: noteType,
      pageNumber: notePageNumber.trim() || undefined,
      tags,
      createdAt: Date.now(),
    };

    onUpdate({ ...book, notes: [newNote, ...book.notes] });
    setNoteContent('');
    setNoteType('thought');
    setNotePageNumber('');
    setNoteTags('');
    setIsAddingNote(false);
  };

  const handleDeleteNote = (noteId: string) => {
    onUpdate({ ...book, notes: book.notes.filter(n => n.id !== noteId) });
  };

  const handleRating = (rating: number) => {
    onUpdate({ ...book, rating });
  };

  const handleStatusChange = (status: ReadingStatus) => {
    const updates: Partial<Book> = { status };
    if (status === 'read' && !book.finishedAt) {
      updates.finishedAt = Date.now();
    }
    onUpdate({ ...book, ...updates });
  };

  const handleProgressChange = (currentPage: number) => {
    onUpdate({ ...book, currentPage });
  };

  // ─── Chat ─────────────────────────────────────────────────────────────────

  const buildSystemContext = () => {
    const notesText = book.notes.length > 0
      ? book.notes.map(n => `- [${n.type}] "${n.content}"${n.pageNumber ? ` (p.${n.pageNumber})` : ''}`).join('\n')
      : 'No notes yet.';

    return `You are a helpful reading assistant discussing the book "${book.title}" by ${book.author}.
${book.description ? `Book description: ${book.description}` : ''}
The reader's notes:\n${notesText}
Be concise, insightful, and help the reader reflect on the book.`;
  };

  const sendChatMessage = async () => {
    const userText = chatInput.trim();
    if (!userText || isSending) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userText,
    };

    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsSending(true);
    setChatError('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

      // Build history for the chat session.
      // BUG FIX: guard against messages with undefined/empty content before
      // mapping them into Gemini's history format. Without this check,
      // accessing `msg.content` on a message that somehow lacks the field
      // would throw "undefined is not an object (evaluating 'i.content.filter')".
      const validHistory = chatMessages.filter(
        (msg): msg is ChatMessage => typeof msg.content === 'string' && msg.content.length > 0
      );

      const geminiHistory = validHistory.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }],
      }));

      const chat = ai.chats.create({
        model: 'gemini-2.0-flash',
        config: {
          systemInstruction: buildSystemContext(),
        },
        history: geminiHistory,
      });

      const response = await chat.sendMessage({ message: userText });

      // Guard: response.text can be undefined when the model response is
      // filtered by the content safety system (candidates[0].content is
      // undefined in that case). Fall back to a safe message.
      const modelText = response.text ?? 'Sorry, I could not generate a response.';

      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: modelText,
      };

      setChatMessages(prev => [...prev, modelMsg]);
    } catch (err) {
      setChatError('Failed to get response. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleChatKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  const progressPercent = book.totalPages > 0
    ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100))
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors text-sm font-medium">
          <ArrowLeft size={16} />
          <span>Library</span>
        </button>
        <div className="h-4 w-px bg-slate-200" />
        <p className="font-semibold text-slate-900 truncate">{book.title}</p>
        <button
          onClick={() => onDelete(book.id)}
          className="ml-auto text-slate-400 hover:text-red-500 transition-colors"
          title="Delete book"
        >
          <Trash2 size={16} />
        </button>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        {/* Book info card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-6 flex gap-6">
          {/* Cover */}
          <div className={`flex-shrink-0 w-24 h-36 rounded-xl bg-gradient-to-br ${book.coverStyle} flex items-center justify-center shadow-md`}>
            {book.coverUrl
              ? <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover rounded-xl" />
              : <BookOpen size={24} className="text-slate-500" />
            }
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-xl text-slate-900 leading-tight mb-0.5">{book.title}</h1>
            <p className="text-slate-500 text-sm mb-3">{book.author}</p>

            {/* Rating */}
            <div className="flex items-center gap-1 mb-3">
              {[1, 2, 3, 4, 5].map(star => (
                <button key={star} onClick={() => handleRating(star)}>
                  <Star
                    size={16}
                    className={`transition-colors ${star <= book.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200 hover:text-amber-300'}`}
                  />
                </button>
              ))}
            </div>

            {/* Status selector */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {(Object.keys(STATUS_CONFIG) as ReadingStatus[]).map(s => {
                const cfg = STATUS_CONFIG[s];
                const Icon = cfg.icon;
                return (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                      book.status === s
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <Icon size={10} />
                    {cfg.label}
                  </button>
                );
              })}
            </div>

            {/* Progress */}
            {book.totalPages > 0 && (
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Progress</span>
                  <span>{book.currentPage} / {book.totalPages} pages ({progressPercent}%)</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 mb-1.5">
                  <div
                    className="bg-indigo-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={book.totalPages}
                  value={book.currentPage}
                  onChange={e => handleProgressChange(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>
            )}

            {book.description && (
              <p className="text-xs text-slate-500 mt-2 line-clamp-2">{book.description}</p>
            )}
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-100 mb-6 w-fit">
          <button
            onClick={() => setActiveTab('notes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'notes' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Tag size={14} />
            Notes ({book.notes.length})
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'chat' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <MessageSquare size={14} />
            AI Chat
          </button>
        </div>

        {/* ── Notes tab ── */}
        {activeTab === 'notes' && (
          <div>
            {/* Add note */}
            {isAddingNote ? (
              <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-4 mb-4">
                <textarea
                  autoFocus
                  value={noteContent}
                  onChange={e => setNoteContent(e.target.value)}
                  placeholder="Write your note..."
                  rows={4}
                  className="w-full text-sm text-slate-700 resize-none focus:outline-none mb-3"
                />
                <div className="flex flex-wrap gap-2 mb-3">
                  <div className="flex gap-1">
                    {NOTE_TYPE_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setNoteType(opt.value)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${noteType === opt.value ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Page #"
                    value={notePageNumber}
                    onChange={e => setNotePageNumber(e.target.value)}
                    className="px-2.5 py-1 rounded-full border border-slate-200 text-xs w-20 focus:outline-none focus:border-indigo-400"
                  />
                  <input
                    type="text"
                    placeholder="Tags (comma separated)"
                    value={noteTags}
                    onChange={e => setNoteTags(e.target.value)}
                    className="px-2.5 py-1 rounded-full border border-slate-200 text-xs flex-1 min-w-32 focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setIsAddingNote(false)}
                    className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddNote}
                    disabled={!noteContent.trim()}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setIsAddingNote(true)}
                className="w-full flex items-center justify-center gap-2 p-4 border-2 border-dashed border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 rounded-2xl text-slate-400 hover:text-indigo-500 transition-all text-sm font-medium mb-4"
              >
                <Plus size={16} />
                Add Note
              </button>
            )}

            {/* Notes list */}
            <div className="space-y-3">
              {book.notes.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Tag size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No notes yet. Add your first one!</p>
                </div>
              ) : (
                book.notes.map(note => (
                  <div key={note.id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-slate-700 leading-relaxed flex-1">{note.content}</p>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="flex-shrink-0 text-slate-300 hover:text-red-400 transition-colors mt-0.5"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        note.type === 'quote' ? 'bg-indigo-50 text-indigo-600'
                        : note.type === 'thought' ? 'bg-amber-50 text-amber-600'
                        : 'bg-emerald-50 text-emerald-600'
                      }`}>
                        {note.type}
                      </span>
                      {note.pageNumber && (
                        <span className="text-xs text-slate-400">p. {note.pageNumber}</span>
                      )}
                      {note.tags.map(tag => (
                        <span key={tag} className="bg-slate-100 text-slate-500 text-xs px-2 py-0.5 rounded-full">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ── Chat tab ── */}
        {activeTab === 'chat' && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col" style={{ height: '60vh' }}>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                  <MessageSquare size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Ask me anything about <span className="font-medium text-slate-600">"{book.title}"</span></p>
                </div>
              )}
              {chatMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-slate-900 text-white rounded-br-sm'
                      : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 px-4 py-2.5 rounded-2xl rounded-bl-sm">
                    <Loader size={14} className="animate-spin text-slate-400" />
                  </div>
                </div>
              )}
              {chatError && (
                <p className="text-xs text-red-500 text-center">{chatError}</p>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-slate-100 p-3 flex gap-2">
              <textarea
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={handleChatKeyDown}
                placeholder="Ask about the book… (Enter to send)"
                rows={2}
                className="flex-1 text-sm text-slate-700 resize-none focus:outline-none p-2 rounded-xl border border-slate-200 focus:border-indigo-400 transition-colors"
              />
              <button
                onClick={sendChatMessage}
                disabled={!chatInput.trim() || isSending}
                className="self-end p-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors disabled:opacity-50"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default BookDetail;
