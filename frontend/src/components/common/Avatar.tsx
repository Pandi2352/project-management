import React from 'react';

interface AvatarProps {
  name: string;
  imageUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
};

export const Avatar: React.FC<AvatarProps> = ({ name, imageUrl, size = 'sm', className = '' }) => {
  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Color generator based on name hash for unique background colors
  const getRandomBgColor = (text: string) => {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = text.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = [
      'bg-red-500 text-white',
      'bg-orange-500 text-white',
      'bg-amber-500 text-white',
      'bg-green-500 text-white',
      'bg-emerald-500 text-white',
      'bg-teal-500 text-white',
      'bg-blue-500 text-white',
      'bg-indigo-500 text-white',
      'bg-violet-500 text-white',
      'bg-purple-500 text-white',
      'bg-fuchsia-500 text-white',
      'bg-pink-500 text-white',
    ];
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${sizeMap[size]} ${
        imageUrl ? 'bg-slate-100' : getRandomBgColor(name)
      } ${className}`}
      title={name}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          className="h-full w-full object-cover"
          onError={(e) => {
            // fallback if image fails to load
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : (
        <span className="font-semibold tracking-wider">{getInitials(name)}</span>
      )}
    </div>
  );
};
