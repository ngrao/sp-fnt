'use client';
import React, { useState, useEffect } from 'react';
import { Star, Trash2, Loader2, MessageSquare, User, Mail, Calendar } from 'lucide-react';
import moment from 'moment';

interface FeedbackItem {
  id: string;
  clientName: string;
  clientEmail?: string;
  rating: number;
  message: string;
  createdAt: string;
}

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          size={size}
          className={i <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'}
        />
      ))}
    </div>
  );
}

function AverageRating({ items }: { items: FeedbackItem[] }) {
  if (!items.length) return null;
  const avg = items.reduce((sum, f) => sum + f.rating, 0) / items.length;
  const counts = [5, 4, 3, 2, 1].map(r => ({
    rating: r,
    count: items.filter(f => f.rating === r).length,
  }));

  return (
    <div className="flex items-center gap-6 p-4 bg-gray-50 rounded-xl mb-4">
      <div className="text-center shrink-0">
        <p className="text-3xl font-bold text-gray-900">{avg.toFixed(1)}</p>
        <StarRating rating={Math.round(avg)} size={13} />
        <p className="text-xs text-gray-400 mt-1">{items.length} review{items.length !== 1 ? 's' : ''}</p>
      </div>
      <div className="flex-1 space-y-1">
        {counts.map(({ rating, count }) => (
          <div key={rating} className="flex items-center gap-2">
            <span className="text-xs text-gray-500 w-3">{rating}</span>
            <Star size={10} className="text-yellow-400 fill-yellow-400 shrink-0" />
            <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-400 rounded-full transition-all"
                style={{ width: items.length ? `${(count / items.length) * 100}%` : '0%' }}
              />
            </div>
            <span className="text-xs text-gray-400 w-4 text-right">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Feedback({ tenantId }: { tenantId: string | null }) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${apiUrl}/feedback?tenantId=${tenantId}`);
        if (!res.ok) return;
        const data = await res.json();
        setItems(Array.isArray(data) ? data : []);
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tenantId]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this feedback?')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${apiUrl}/feedback/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      setItems(prev => prev.filter(f => f.id !== id));
    } catch {
      alert('Failed to delete feedback.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare size={15} className="text-blue-500" />
        <h2 className="text-sm font-semibold text-gray-700">Client Feedback</h2>
        {loading && <Loader2 size={13} className="animate-spin text-gray-400" />}
        {!loading && (
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{items.length}</span>
        )}
      </div>

      {/* Average rating bar */}
      {items.length > 0 && <AverageRating items={items} />}

      {/* Feedback list */}
      {items.length === 0 && !loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400 gap-2">
          <MessageSquare size={32} className="text-gray-200" />
          <p className="text-sm">No feedback received yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(item => (
            <div
              key={item.id}
              className="group border border-gray-100 rounded-xl p-4 hover:border-gray-200 hover:bg-gray-50 transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold shrink-0">
                    {item.clientName[0].toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    {/* Name + rating */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-800">{item.clientName}</span>
                      <StarRating rating={item.rating} />
                    </div>

                    {/* Email */}
                    {item.clientEmail && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <Mail size={11} className="text-gray-400" />
                        <span className="text-xs text-gray-400">{item.clientEmail}</span>
                      </div>
                    )}

                    {/* Message */}
                    <p className="text-sm text-gray-700 mt-2 leading-relaxed">{item.message}</p>

                    {/* Date */}
                    <div className="flex items-center gap-1 mt-2">
                      <Calendar size={11} className="text-gray-300" />
                      <span className="text-xs text-gray-400">{moment(item.createdAt).format('DD MMM YYYY')}</span>
                      <span className="text-xs text-gray-300">·</span>
                      <span className="text-xs text-gray-400">{moment(item.createdAt).fromNow()}</span>
                    </div>
                  </div>
                </div>

                {/* Delete */}
                <button
                  onClick={() => handleDelete(item.id)}
                  disabled={deletingId === item.id}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-red-400 hover:bg-red-50 disabled:opacity-40 transition-all shrink-0"
                >
                  {deletingId === item.id
                    ? <Loader2 size={14} className="animate-spin" />
                    : <Trash2 size={14} />
                  }
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
