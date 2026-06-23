import React, { useState } from 'react';
import { Heart, Send, Inbox, Loader2, AlertCircle, RefreshCw, PartyPopper } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Drawer } from '../../components/common/Drawer';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useKudosList, useKudosReceived, useKudosSent, useDeleteKudos } from '../../hooks/useKudos';
import { getApiErrorMessage } from '../../services/apiClient';
import { KudosCard } from './components/KudosCard';
import { KudosForm } from './components/KudosForm';
import { Confetti } from './components/Confetti';
import type { Kudos } from '../../types/kudos';

export const KudosPage: React.FC = () => {
  const toast = useToast();
  const { user } = useAuth();
  const { data: allKudos, isLoading, isError, error, refetch, isFetching } = useKudosList();
  const { data: receivedKudos } = useKudosReceived();
  const { data: sentKudos } = useKudosSent();
  const deleteKudos = useDeleteKudos();

  const [activeTab, setActiveTab] = useState<'wall' | 'received' | 'sent'>('wall');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const kudosMap = {
    wall: allKudos || [],
    received: receivedKudos || [],
    sent: sentKudos || [],
  };

  const displayedKudos = kudosMap[activeTab];

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteKudos.mutateAsync(deletingId);
      toast.success('Kudos deleted');
      setDeletingId(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete kudos'));
    }
  };

  const canDelete = (k: Kudos) => k.sender.userId === user?.id;

  const tabs = [
    { id: 'wall' as const, label: 'Wall of Fame', icon: PartyPopper, count: allKudos?.length },
    { id: 'received' as const, label: 'Received', icon: Inbox, count: receivedKudos?.length },
    { id: 'sent' as const, label: 'Sent', icon: Send, count: sentKudos?.length },
  ];

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="bg-rose-50 text-rose-500 rounded-md p-2 border border-rose-200 flex items-center justify-center">
            <Heart className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Kudos
              {isFetching && !isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </h1>
            <p className="text-xs text-slate-500 font-semibold">Recognize and celebrate your team</p>
          </div>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setDrawerOpen(true)}
          icon={<Heart className="h-4 w-4" />}
          className="font-semibold tracking-wide shrink-0"
        >
          Send Kudos
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1 w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  activeTab === tab.id ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-500'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p className="text-sm font-medium">Loading kudos…</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4 border border-red-100">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">Could not load kudos</h3>
          <p className="text-sm text-slate-500 max-w-sm mb-5">{getApiErrorMessage(error)}</p>
          <Button variant="primary" size="sm" onClick={() => refetch()} icon={<RefreshCw className="h-4 w-4" />}>Retry</Button>
        </div>
      ) : displayedKudos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-rose-50 text-rose-400 p-4 rounded-full mb-4 border border-rose-100">
            <Heart className="h-8 w-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800 mb-1">
            {activeTab === 'wall' ? 'No kudos yet' : activeTab === 'received' ? 'No kudos received' : 'No kudos sent'}
          </h3>
          <p className="text-sm text-slate-500 max-w-sm mb-5">
            {activeTab === 'wall'
              ? 'Be the first to recognize someone on your team!'
              : activeTab === 'received'
              ? 'When someone sends you kudos, they will appear here.'
              : 'Send your first kudos to a teammate!'}
          </p>
          {activeTab !== 'sent' && (
            <Button variant="primary" size="sm" onClick={() => setDrawerOpen(true)} icon={<Heart className="h-4 w-4" />}>
              Send Kudos
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedKudos.map((k) => (
            <KudosCard
              key={k.id}
              kudos={k}
              canDelete={canDelete(k)}
              onDelete={(id) => setDeletingId(id)}
            />
          ))}
        </div>
      )}

      {/* Send Kudos Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Send Kudos"
        widthClass="max-w-lg"
      >
        <KudosForm
          onSuccess={() => {
            setDrawerOpen(false);
            setShowConfetti(true);
          }}
          onCancel={() => setDrawerOpen(false)}
        />
      </Drawer>

      {/* Celebration animation overlay */}
      <Confetti active={showConfetti} onClose={() => setShowConfetti(false)} />

      <ConfirmDialog
        isOpen={deletingId !== null}
        onCancel={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Kudos"
        message="Are you sure you want to delete this kudos? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteKudos.isPending}
      />
    </div>
  );
};
