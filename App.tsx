import React, { useState, useEffect, useMemo } from 'react';
import { Book, ReadingStatus } from './types';
import BookCard from './components/BookCard';
import BookDetail from './components/BookDetail';
import AddBookModal from './components/AddBookModal';
import { STATUS_CONFIG } from './constants';
import { Plus, Search, Library } from 'lucide-react';

const App: React.FC = () => {
  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem('ink-thought-books');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<ReadingStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    localStorage.setItem('ink-thought-books', JSON.stringify(books));
  }, [books]);

  const handleAddBook = (newBook: Book) => {
    setBooks(prev => [newBook, ...prev]);
  };

  const handleUpdateBook = (updatedBook: Book) => {
    setBooks(prev => prev.map(b => b.id === updatedBook.id ? updatedBook : b));
  };

  const handleDeleteBook = (id: string) => {
    if(window.confirm("Are you sure you want to delete this book?")) {
        setBooks(prev => prev.filter(b => b.id !== id));
        setActiveBookId(null);
    }
  };

  const filteredBooks = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return books
      .filter(book => filterStatus === 'all' || book.status === filterStatus)
      .filter(book => {
        const matchTitle = book.title.toLowerCase().includes(query);
        const matchAuthor = book.author.toLowerCase().includes(query);
        // Deep search in notes content and tags
        const matchNotes = book.notes.some(note => 
            note.content.toLowerCase().includes(query) || 
            (note.tags && note.tags.some(tag => tag.toLowerCase().includes(query)))
        );
        return matchTitle || matchAuthor || matchNotes;
      });
  }, [books, filterStatus, searchQuery]);

  const activeBook = useMemo(() => 
    books.find(b => b.id === activeBookId), 
  [books, activeBookId]);

  if (activeBook) {
    return (
      <BookDetail 
        book={activeBook} 
        onBack={() => setActiveBookId(null)}
        onUpdate={handleUpdateBook}
        onDelete={handleDeleteBook}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-slate-900 text-white p-2 rounded-lg">
             <Library size={20} />
          </div>
          <div>
              <h1 className="font-bold text-xl tracking-tight text-slate-900">Ink & Thought</h1>
          </div>
        </div>

        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-full font-medium text-sm flex items-center gap-2 transition-all shadow-sm hover:shadow-md"
        >
          <Plus size={16} />
          <span>Add Book</span>
        </button>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        
        {/* Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            {/* Filter Tabs */}
            <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-100 overflow-x-auto no-scrollbar">
                <button 
                    onClick={() => setFilterStatus('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${filterStatus === 'all' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    All Books
                </button>
                {(Object.keys(STATUS_CONFIG) as ReadingStatus[]).map((status) => (
                    <button 
                        key={status}
                        onClick={() => setFilterStatus(status)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${filterStatus === status ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        {STATUS_CONFIG[status].label}
                    </button>
                ))}
            </div>

            {/* Search */}
            <div className="relative group">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                <input 
                    type="text" 
                    placeholder="Search by title, note, or tag..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 w-full md:w-64 transition-all"
                />
            </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
             <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/50">
                 <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">Total Books</p>
                 <p className="text-2xl font-bold text-indigo-900">{books.length}</p>
             </div>
             <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100/50">
                 <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">Read</p>
                 <p className="text-2xl font-bold text-emerald-900">{books.filter(b => b.status === 'read').length}</p>
             </div>
             <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100/50">
                 <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">Reading</p>
                 <p className="text-2xl font-bold text-amber-900">{books.filter(b => b.status === 'reading').length}</p>
             </div>
             <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                 <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Total Notes</p>
                 <p className="text-2xl font-bold text-slate-700">{books.reduce((acc, curr) => acc + curr.notes.length, 0)}</p>
             </div>
        </div>

        {/* Grid */}
        {filteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredBooks.map(book => (
              <BookCard 
                key={book.id} 
                book={book} 
                onClick={(b) => setActiveBookId(b.id)} 
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
             <div className="bg-white inline-flex p-4 rounded-full shadow-sm mb-4">
                <Search size={24} className="text-slate-300" />
             </div>
             <h3 className="text-slate-900 font-medium mb-1">No books found</h3>
             <p className="text-slate-500 text-sm">Try adjusting your filters or adding a new book.</p>
          </div>
        )}
      </main>

      <AddBookModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={handleAddBook} 
      />
    </div>
  );
};

export default App;
