import React from 'react';
import { Book } from '../types';
import { STATUS_CONFIG } from '../constants';
import { Star } from 'lucide-react';

interface BookCardProps {
  book: Book;
  onClick: (book: Book) => void;
}

const BookCard: React.FC<BookCardProps> = ({ book, onClick }) => {
  const statusConfig = STATUS_CONFIG[book.status];
  const StatusIcon = statusConfig.icon;

  return (
    <div
      onClick={() => onClick(book)}
      className="group cursor-pointer rounded-2xl overflow-hidden bg-white shadow-sm hover:shadow-lg border border-slate-100 hover:border-slate-200 transition-all duration-200 hover:-translate-y-0.5 flex flex-col"
    >
      {/* Cover */}
      <div className={`relative h-48 bg-gradient-to-br ${book.coverStyle} flex items-center justify-center flex-shrink-0`}>
        {book.coverUrl ? (
          <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
        ) : (
          <div className="text-center p-4">
            <p className="font-bold text-slate-700 text-sm line-clamp-3 leading-tight">{book.title}</p>
          </div>
        )}
        {/* Status badge */}
        <div className={`absolute top-2 right-2 flex items-center gap-1 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium ${statusConfig.color}`}>
          <StatusIcon size={10} />
          <span>{statusConfig.label}</span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col gap-1 flex-1">
        <p className="font-semibold text-slate-900 text-sm line-clamp-2 leading-tight">{book.title}</p>
        <p className="text-xs text-slate-500 line-clamp-1">{book.author}</p>

        <div className="flex items-center justify-between mt-auto pt-2">
          {/* Rating */}
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(star => (
              <Star
                key={star}
                size={10}
                className={star <= book.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}
              />
            ))}
          </div>
          {/* Notes count */}
          <span className="text-xs text-slate-400">{book.notes.length} note{book.notes.length !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </div>
  );
};

export default BookCard;
