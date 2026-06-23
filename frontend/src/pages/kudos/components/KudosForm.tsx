import React, { useState, useMemo } from 'react';
import { Send, Image, SmilePlus } from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Select } from '../../../components/common/Select';
import { Input } from '../../../components/common/Input';
import { useToast } from '../../../components/common/toast/ToastContext';
import { useUsers } from '../../../hooks/useUsers';
import { useCreateKudos } from '../../../hooks/useKudos';
import { GifPicker } from './GifPicker';
import { EmojiPicker } from './EmojiPicker';
import { baseURL } from '../../../services/apiClient';

const proxyUrl = (url: string) => `${baseURL}/kudos/gif-proxy?url=${encodeURIComponent(url)}`;

interface KudosFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const KudosForm: React.FC<KudosFormProps> = ({ onSuccess, onCancel }) => {
  const toast = useToast();
  const { data: usersData } = useUsers({ page: 1, limit: 200 });
  const createKudos = useCreateKudos();

  const [recipientId, setRecipientId] = useState('');
  const [message, setMessage] = useState('');
  const [selectedGif, setSelectedGif] = useState<{ url: string; previewUrl: string; width: number; height: number } | null>(null);
  const [selectedEmoji, setSelectedEmoji] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const allUsers = usersData?.items ?? [];
  const userOptions = useMemo(
    () => allUsers.map((u) => ({ value: u.id, label: u.name })),
    [allUsers],
  );

  const selectedUser = allUsers.find((u) => u.id === recipientId);

  const addTag = () => {
    const t = tagsInput.trim().replace(/^#/, '');
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
      setTagsInput('');
    }
  };

  const removeTag = (t: string) => setTags(tags.filter((x) => x !== t));

  const handleSubmit = async () => {
    if (!recipientId) { toast.error('Please select a recipient'); return; }
    if (!message.trim()) { toast.error('Please write a message'); return; }
    if (!selectedGif && !selectedEmoji) { toast.error('Please pick a GIF or emoji'); return; }

    try {
      await createKudos.mutateAsync({
        recipientId,
        recipientName: selectedUser!.name,
        recipientEmail: selectedUser!.email,
        message: message.trim(),
        gif: selectedGif || undefined,
        emoji: selectedEmoji || undefined,
        tags: tags.length > 0 ? tags : undefined,
      });
      toast.success('Kudos sent!');
      onSuccess();
    } catch (err) {
      toast.error('Failed to send kudos');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Recipient *</label>
        <Select
          value={recipientId}
          options={userOptions}
          onChange={setRecipientId}
          placeholder="Select a team member…"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Message *</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Say something nice…"
          maxLength={280}
          rows={3}
          className="w-full px-3 py-2.5 rounded-md border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 resize-none"
        />
        <span className="text-[10px] text-slate-400 text-right">{message.length}/280</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-600">GIF or Emoji *</label>
        {selectedGif ? (
          <div className="relative inline-block w-40">
            <img src={proxyUrl(selectedGif.previewUrl)} alt="Selected GIF" className="rounded-md border border-slate-200 w-full h-24 object-cover" />
            <button
              onClick={() => setSelectedGif(null)}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-5 w-5 flex items-center justify-center text-xs hover:bg-red-600 cursor-pointer"
            >
              ×
            </button>
          </div>
        ) : selectedEmoji ? (
          <div className="flex items-center gap-2">
            <span className="text-4xl">{selectedEmoji}</span>
            <button
              onClick={() => setSelectedEmoji('')}
              className="text-xs text-red-500 hover:text-red-700 cursor-pointer"
            >
              Remove
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => setShowGifPicker(true)} icon={<Image className="h-4 w-4" />}>
              Pick GIF
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowEmojiPicker(true)} icon={<SmilePlus className="h-4 w-4" />}>
              Pick Emoji
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Tags</label>
        <div className="flex items-center gap-2">
          <Input
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
            placeholder="Type a tag and press Enter"
            className="flex-1"
          />
          <Button variant="outline" size="sm" onClick={addTag} disabled={!tagsInput.trim()}>Add</Button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {tags.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                #{tag}
                <button onClick={() => removeTag(tag)} className="hover:text-red-500 cursor-pointer">×</button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-2">
        <Button
          variant="primary"
          onClick={handleSubmit}
          className="flex-1 justify-center"
          isLoading={createKudos.isPending}
          icon={<Send className="h-4 w-4" />}
        >
          Send Kudos
        </Button>
        <Button variant="outline" onClick={onCancel} className="flex-1 justify-center">
          Cancel
        </Button>
      </div>

      {showGifPicker && (
        <GifPicker
          onSelect={(gif) => { setSelectedGif(gif); setShowGifPicker(false); }}
          onClose={() => setShowGifPicker(false)}
        />
      )}
      {showEmojiPicker && (
        <EmojiPicker
          onSelect={(emoji) => { setSelectedEmoji(emoji); }}
          onClose={() => setShowEmojiPicker(false)}
        />
      )}
    </div>
  );
};
