import React, { useState } from 'react';
import { Avatar } from '../../../components/common/Avatar';
import { formatDateTime } from '../../../utils/format';
import type { Kudos } from '../../../types/kudos';
import { Trash2, Heart } from 'lucide-react';
import { baseURL } from '../../../services/apiClient';
import { useAuth } from '../../../context/AuthContext';
import { useToggleLikeKudos } from '../../../hooks/useKudos';

interface KudosCardProps {
  kudos: Kudos;
  canDelete: boolean;
  onDelete: (id: string) => void;
}

const proxyUrl = (url: string) => `${baseURL}/kudos/gif-proxy?url=${encodeURIComponent(url)}`;

export const KudosCard: React.FC<KudosCardProps> = ({ kudos, canDelete, onDelete }) => {
  const [imgError, setImgError] = useState(false);
  const { user } = useAuth();
  const toggleLike = useToggleLikeKudos();

  const hasLiked = user && (kudos.likes ?? []).includes(user.id);
  const likesCount = (kudos.likes ?? []).length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-slate-300 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
      <div>
        {kudos.gif && !imgError && (
          <div className="w-full bg-slate-100 flex items-center justify-center overflow-hidden">
            <img
              src={proxyUrl(kudos.gif.url)}
              alt=""
              className="w-full max-h-64 object-contain"
              style={{ maxWidth: kudos.gif.width || 480 }}
              onError={() => setImgError(true)}
            />
          </div>
        )}
        {kudos.emoji && !kudos.gif && (
          <div className="w-full py-8 flex items-center justify-center bg-gradient-to-br from-rose-50 to-purple-50">
            <span className="text-5xl">{kudos.emoji}</span>
          </div>
        )}
        <div className="p-4 space-y-3">
          <p className="text-sm text-slate-705 leading-relaxed font-medium">{kudos.message}</p>
          {kudos.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {kudos.tags.map((tag) => (
                <span key={tag} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 select-none">
          {/* Likes/Heart section */}
          <button
            onClick={() => toggleLike.mutate(kudos.id)}
            disabled={toggleLike.isPending}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-all duration-200 cursor-pointer ${
              hasLiked
                ? 'bg-rose-50 text-rose-600 border border-rose-150 hover:bg-rose-100/50'
                : 'bg-slate-50 text-slate-500 border border-slate-150/60 hover:bg-slate-100 hover:text-slate-750'
            }`}
            title={hasLiked ? 'Unlike kudos' : 'Like kudos'}
          >
            <Heart className={`h-4 w-4 transition-transform active:scale-125 duration-150 ${hasLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{likesCount}</span>
          </button>

          {/* User info / target */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex -space-x-1.5 shrink-0">
              <Avatar name={kudos.sender.name} size="xs" />
              <Avatar name={kudos.recipient.name} size="xs" />
            </div>
            <div className="text-[10px] text-slate-500 truncate max-w-[90px] sm:max-w-[120px]">
              <span className="font-bold text-slate-800">{kudos.sender.name.split(' ')[0]}</span>
              <span className="mx-0.5 text-slate-400">→</span>
              <span className="font-bold text-slate-800">{kudos.recipient.name.split(' ')[0]}</span>
            </div>
          </div>

          {/* Time & actions */}
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[9px] text-slate-400 font-semibold">{formatDateTime(kudos.createdAt)}</span>
            {canDelete && (
              <button
                onClick={() => onDelete(kudos.id)}
                title="Delete kudos"
                className="text-slate-350 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
