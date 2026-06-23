import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Plus,
  Trash2,
  Edit3,
  AlertCircle,
  Loader2,
  Building2,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Folder
} from 'lucide-react';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Drawer } from '../../components/common/Drawer';
import { Select } from '../../components/common/Select';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Avatar } from '../../components/common/Avatar';
import { Badge } from '../../components/common/Badge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/toast/ToastContext';
import {
  useContacts,
  useCreateContact,
  useUpdateContact,
  useDeleteContact
} from '../../hooks/useContacts';
import { useProjects } from '../../hooks/useProjects';
import type { Contact, ContactStatus } from '../../types/contacts';
import { getApiErrorMessage } from '../../services/apiClient';

const PAGE_SIZE = 10;

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'LEAD', label: 'Leads' },
  { value: 'CONTACT', label: 'General Contacts' },
  { value: 'CUSTOMER', label: 'Customers' },
  { value: 'INACTIVE', label: 'Inactive' },
];

const FORM_STATUS_OPTIONS = [
  { value: 'LEAD', label: 'Lead' },
  { value: 'CONTACT', label: 'General Contact' },
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export const ContactsPage: React.FC = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();

  const canCreate = hasPermission('contact:create');
  const canUpdate = hasPermission('contact:update');
  const canDelete = hasPermission('contact:delete');

  const [searchInput, setSearchInput] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [page, setPage] = useState(1);

  // Drawer & form state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formJobTitle, setFormJobTitle] = useState('');
  const [formStatus, setFormStatus] = useState<ContactStatus>('CONTACT');
  const [formNotes, setFormNotes] = useState('');
  const [formProjectId, setFormProjectId] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Delete confirm state
  const [deletingContactId, setDeletingContactId] = useState<string | null>(null);

  // Fetch projects to populate project selector dropdown
  const { data: projectsData } = useProjects({ limit: 100 });
  const projectsList = projectsData?.items ?? [];

  const projectOptions = useMemo(() => {
    return [
      { value: '', label: 'No Project (Unassigned)' },
      ...projectsList.map((p) => ({
        value: p.id,
        label: `[${p.key}] ${p.name}`,
      })),
    ];
  }, [projectsList]);

  // Queries & Mutations
  const listQuery = useMemo(() => {
    const q: any = { page, limit: PAGE_SIZE };
    if (searchInput.trim()) q.search = searchInput.trim();
    if (selectedStatus !== 'all') q.status = selectedStatus;
    return q;
  }, [page, searchInput, selectedStatus]);

  const { data, isLoading, isError, error } = useContacts(listQuery);
  const createMutation = useCreateContact();
  const updateMutation = useUpdateContact();
  const deleteMutation = useDeleteContact();

  const contacts = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // Pagination bounds calculation
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, total);

  // Handle open drawer for create
  const handleOpenCreate = () => {
    setEditingContact(null);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormCompany('');
    setFormJobTitle('');
    setFormStatus('CONTACT');
    setFormNotes('');
    setFormProjectId('');
    setFormErrors({});
    setIsDrawerOpen(true);
  };

  // Handle open drawer for edit
  const handleOpenEdit = (contact: Contact) => {
    setEditingContact(contact);
    setFormName(contact.name);
    setFormEmail(contact.email);
    setFormPhone(contact.phone || '');
    setFormCompany(contact.company || '');
    setFormJobTitle(contact.jobTitle || '');
    setFormStatus(contact.status);
    setFormNotes(contact.notes || '');
    const projId = contact.projectId
      ? (typeof contact.projectId === 'object' ? contact.projectId.id : contact.projectId)
      : '';
    setFormProjectId(projId);
    setFormErrors({});
    setIsDrawerOpen(true);
  };

  // Handle form submission
  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!formName.trim()) errors.name = 'Name is required';
    if (!formEmail.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formEmail)) {
      errors.email = 'Invalid email address';
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      name: formName.trim(),
      email: formEmail.trim().toLowerCase(),
      phone: formPhone.trim(),
      company: formCompany.trim(),
      jobTitle: formJobTitle.trim(),
      status: formStatus,
      notes: formNotes.trim(),
      projectId: formProjectId || null,
    };

    try {
      if (editingContact) {
        await updateMutation.mutateAsync({ id: editingContact.id, payload });
        toast.success('Contact updated successfully');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Contact created successfully');
      }
      setIsDrawerOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save contact'));
    }
  };

  // Handle delete
  const handleDeleteConfirm = async () => {
    if (!deletingContactId) return;
    try {
      await deleteMutation.mutateAsync(deletingContactId);
      toast.success('Contact deleted successfully');
      setDeletingContactId(null);
      
      if (contacts.length === 1 && page > 1) {
        setPage(page - 1);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete contact'));
    }
  };


  // Helper to resolve status badge styling
  const getStatusBadgeColor = (status: ContactStatus) => {
    switch (status) {
      case 'LEAD': return 'amber';
      case 'CONTACT': return 'blue';
      case 'CUSTOMER': return 'indigo';
      case 'INACTIVE': return 'slate';
      default: return 'slate';
    }
  };

  return (
    <div className="flex-1 p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="bg-slate-100 text-slate-700 rounded-md p-2 border border-slate-200 flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">Contacts Directory</h1>
            <p className="text-[11px] text-slate-500 font-semibold">{total} Total Contacts</p>
          </div>
        </div>
        
        {canCreate && (
          <Button
            onClick={handleOpenCreate}
            variant="primary"
            size="sm"
            icon={<Plus className="h-4 w-4" />}
          >
            Add Contact
          </Button>
        )}
      </div>

      {/* Toolbar / Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, company..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 bg-white rounded-md text-sm placeholder-slate-400 text-slate-800 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/35 transition"
          />
        </div>

        {/* Status Filter */}
        <div className="w-full md:w-48">
          <Select
            options={STATUS_FILTER_OPTIONS}
            value={selectedStatus}
            onChange={(val) => {
              setSelectedStatus(val);
              setPage(1);
            }}
            placeholder="All Statuses"
          />
        </div>
      </div>

      {/* List content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400 bg-white border border-slate-200 rounded-md">
          <Loader2 className="h-8 w-8 animate-spin mb-3 text-slate-300" />
          <p className="text-xs font-medium">Loading contact list…</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white border border-slate-200 rounded-md">
          <div className="bg-slate-50 text-slate-400 p-3 rounded-full mb-4 border border-slate-100">
            <AlertCircle className="h-7 w-7" />
          </div>
          <p className="text-xs text-slate-500 font-semibold">{getApiErrorMessage(error)}</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
              <thead className="bg-slate-50/80 text-slate-500 font-bold text-xs uppercase tracking-wider select-none">
                <tr>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Contact Name</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Company</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Project</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Job Title</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Email</th>
                  <th className="px-6 py-3.5 font-extrabold whitespace-nowrap">Phone</th>
                  <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Status</th>
                  {(canUpdate || canDelete) && (
                    <th className="px-4 py-3.5 font-extrabold text-center whitespace-nowrap">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80 bg-white/40">
                {contacts.length === 0 ? (
                  <tr>
                    <td colSpan={canUpdate || canDelete ? 8 : 7} className="px-6 py-12 text-center text-slate-400 italic">
                      No contacts found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  contacts.map((contact) => {
                    return (
                      <tr
                        key={contact.id}
                        onClick={() => handleOpenEdit(contact)}
                        className="hover:bg-primary-glow/10 transition-colors cursor-pointer duration-150"
                      >

                        {/* Name & Avatar */}
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={contact.name} size="xs" />
                            <span className="font-bold text-slate-900 hover:text-primary hover:underline transition-colors">
                              {contact.name}
                            </span>
                          </div>
                        </td>

                        {/* Company */}
                        <td className="px-6 py-3.5 text-slate-600 font-medium whitespace-nowrap">
                          {contact.company ? (
                            <div className="flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>{contact.company}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-xs">Unassigned</span>
                          )}
                        </td>

                        {/* Project */}
                        <td className="px-6 py-3.5 text-slate-600 font-medium whitespace-nowrap">
                          {contact.projectId && typeof contact.projectId === 'object' ? (
                            <div className="flex items-center gap-1.5">
                              <Folder className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded px-1.5 py-0.5">
                                {contact.projectId.key}
                              </span>
                              <span className="text-xs text-slate-700 truncate max-w-[150px]" title={contact.projectId.name}>
                                {contact.projectId.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-xs">Unassigned</span>
                          )}
                        </td>

                        {/* Job title */}
                        <td className="px-6 py-3.5 text-slate-600 font-medium whitespace-nowrap">
                          {contact.jobTitle ? (
                            <div className="flex items-center gap-1.5">
                              <Briefcase className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>{contact.jobTitle}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic text-xs">—</span>
                          )}
                        </td>

                        {/* Email */}
                        <td className="px-6 py-3.5 text-slate-500 font-mono text-xs whitespace-nowrap">
                          {contact.email}
                        </td>

                        {/* Phone */}
                        <td className="px-6 py-3.5 text-slate-550 whitespace-nowrap text-xs font-semibold">
                          {contact.phone || <span className="text-slate-400 italic font-normal">—</span>}
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <Badge color={getStatusBadgeColor(contact.status)}>
                            {contact.status}
                          </Badge>
                        </td>

                        {/* Actions */}
                        {(canUpdate || canDelete) && (
                          <td className="px-4 py-3.5 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-2">
                              {canUpdate && (
                                <button
                                  onClick={() => handleOpenEdit(contact)}
                                  className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100/60 rounded transition cursor-pointer"
                                  title="Edit Contact"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => setDeletingContactId(contact.id)}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                                  title="Delete Contact"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {total > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-200/70 bg-slate-50/40">
              <p className="text-xs text-slate-500 font-medium">
                Showing <span className="font-bold text-slate-700">{rangeStart}–{rangeEnd}</span> of{' '}
                <span className="font-bold text-slate-700">{total}</span> contacts
              </p>
              
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>
                <span className="text-xs font-semibold text-slate-600 px-1">
                  Page {page} of {totalPages}
                </span>
                <Button
                  onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                  disabled={page === totalPages}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1 text-xs"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Slide-over Drawer for Create / Edit */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingContact ? 'Edit Contact Details' : 'Create New Contact'}
      >
        <form onSubmit={handleSaveContact} className="space-y-4">
          <Input
            label="Full Name *"
            value={formName}
            onChange={(e) => {
              setFormName(e.target.value);
              setFormErrors(prev => ({ ...prev, name: '' }));
            }}
            error={formErrors.name}
            placeholder="e.g. Alice Smith"
          />

          <Input
            label="Email Address *"
            type="email"
            value={formEmail}
            onChange={(e) => {
              setFormEmail(e.target.value);
              setFormErrors(prev => ({ ...prev, email: '' }));
            }}
            error={formErrors.email}
            placeholder="e.g. alice@acme.com"
          />

          <Input
            label="Phone Number"
            type="tel"
            value={formPhone}
            onChange={(e) => setFormPhone(e.target.value)}
            placeholder="e.g. +1 (555) 019-2834"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Company Name"
              value={formCompany}
              onChange={(e) => setFormCompany(e.target.value)}
              placeholder="e.g. Acme Corporation"
            />
            <Input
              label="Job Title"
              value={formJobTitle}
              onChange={(e) => setFormJobTitle(e.target.value)}
              placeholder="e.g. Account Manager"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Contact Status"
              options={FORM_STATUS_OPTIONS}
              value={formStatus}
              onChange={(val) => setFormStatus(val as ContactStatus)}
            />
            <Select
              label="Associated Project"
              options={projectOptions}
              value={formProjectId}
              onChange={(val) => setFormProjectId(val)}
              placeholder="Select a project"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider">
              Notes &amp; Details
            </label>
            <textarea
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              rows={4}
              placeholder="Add additional context, references, or transaction history..."
              className="block w-full rounded-md border border-slate-300 bg-white py-2 px-3 text-sm placeholder-slate-400 text-slate-800 transition duration-150 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/35"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {editingContact ? 'Save Changes' : 'Create Contact'}
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deletingContactId !== null}
        onCancel={() => setDeletingContactId(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Contact"
        message="Are you sure you want to permanently delete this contact? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};

