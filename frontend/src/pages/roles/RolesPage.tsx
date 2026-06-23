import React, { useState } from 'react';
import { Shield, Lock, Loader2, AlertCircle, Info, ChevronDown, Table, List } from 'lucide-react';
import { useRoles, usePermissionCatalogue } from '../../hooks/useRoles';
import { getApiErrorMessage } from '../../services/apiClient';

export const RolesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'matrix'>('overview');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'Users': true,
    'Projects': true,
    'Roles': true,
  });

  const { data: roles = [], isLoading: rolesLoading, isError, error } = useRoles();
  const { data: catalogue, isLoading: catalogueLoading } = usePermissionCatalogue();

  const isLoading = rolesLoading || catalogueLoading;

  // Helper to group permissions for a specific role based on the catalogue groups
  const getGroupedPermissions = (rolePermissions: string[]) => {
    if (!catalogue || !catalogue.groups) return [];

    if (rolePermissions.includes('*')) {
      return [{ group: 'All', items: ['Full administrative access'] }];
    }

    const result: { group: string; items: string[] }[] = [];

    catalogue.groups.forEach((g) => {
      const matched = g.permissions.filter((p) => rolePermissions.includes(p.key));
      if (matched.length > 0) {
        result.push({
          group: g.group,
          items: matched.map((m) => m.description),
        });
      }
    });

    return result;
  };

  return (
    <div className="flex-1 p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center space-x-3.5">
        <div className="bg-slate-100 text-slate-700 rounded-md p-2 border border-slate-200 flex items-center justify-center">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-800 tracking-tight">Roles &amp; Permissions</h1>
          <p className="text-[11px] text-slate-500 font-semibold">{roles.length} Roles Registered</p>
        </div>
      </div>

      {/* Explanatory Info Card */}
      <div className="bg-white border border-slate-200/80 rounded-md p-4 flex gap-3.5">
        <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-slate-700">About Roles &amp; Permissions</h4>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            SprintIQ operates on Role-Based Access Control (RBAC). 
            Seeded system roles are designated by a lock icon (<Lock className="h-3 w-3 inline text-slate-400 mx-0.5" />) and cannot be deleted or modified. 
            Permissions define granular access rules grouped by system module. Use the tabs below to explore individual roles or review the system-wide Permission Matrix.
          </p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 transition-all border-b-2 cursor-pointer ${
            activeTab === 'overview'
              ? 'border-slate-800 text-slate-800 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <List className="h-3.5 w-3.5" />
          Roles Overview
        </button>
        <button
          onClick={() => setActiveTab('matrix')}
          className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 transition-all border-b-2 cursor-pointer ${
            activeTab === 'matrix'
              ? 'border-slate-800 text-slate-800 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Table className="h-3.5 w-3.5" />
          Permission Matrix &amp; Directory
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin mb-3 text-slate-300" />
          <p className="text-xs font-medium">Loading security database…</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white border border-slate-200 rounded-md">
          <div className="bg-slate-50 text-slate-400 p-3 rounded-full mb-4 border border-slate-100">
            <AlertCircle className="h-7 w-7" />
          </div>
          <p className="text-xs text-slate-500 font-semibold">{getApiErrorMessage(error)}</p>
        </div>
      ) : activeTab === 'overview' ? (
        /* TAB 1: ROLES OVERVIEW CARDS */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role) => (
            <div key={role.id} className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between transition-all duration-200">
              <div className="space-y-3.5">
                {/* Role header info */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      {role.name}
                      {role.isSystem && (
                        <span title="System role (locked)">
                          <Lock className="h-3 w-3 text-slate-400" />
                        </span>
                      )}
                    </h3>
                    <span className="text-[10px] font-mono font-medium text-slate-400 uppercase tracking-tight">{role.key}</span>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-50 text-slate-600 border border-slate-200">
                    {role.permissions.includes('*') ? 'All Permissions' : `${role.permissions.length} actions`}
                  </span>
                </div>

                {role.description && (
                  <p className="text-[11px] text-slate-500 leading-relaxed font-medium">{role.description}</p>
                )}

                {/* Capabilities Grouping */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">
                    Granted Capabilities
                  </span>
                  
                  <div className="space-y-2.5">
                    {getGroupedPermissions(role.permissions).map((group) => (
                      <div key={group.group} className="space-y-1">
                        <span className="text-[9px] font-bold text-slate-500 bg-slate-50 border border-slate-200/50 rounded px-1.5 py-0.5 inline-block">
                          {group.group}
                        </span>
                        <ul className="space-y-1 pl-1">
                          {group.items.map((item) => (
                            <li key={item} className="text-[11px] text-slate-600 flex items-center gap-2">
                              <span className="text-[8px] text-slate-300">•</span>
                              <span className="truncate">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TAB 2: PERMISSION MATRIX & DIRECTORY - ACCORDION VIEW */
        <div className="space-y-3">
          {(catalogue?.groups || []).map((group) => {
            const isOpen = !!expandedGroups[group.group];
            return (
              <div key={group.group} className="bg-white border border-slate-200/60 rounded-md overflow-hidden transition-all duration-200">
                <button
                  onClick={() => setExpandedGroups(p => ({ ...p, [group.group]: !isOpen }))}
                  className="w-full flex items-center justify-between p-3.5 bg-slate-50/40 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">{group.group} Module</span>
                    <span className="text-[10px] bg-slate-100/80 border border-slate-200/50 text-slate-500 font-bold px-2 py-0.5 rounded-full">
                      {group.permissions.length} permissions
                    </span>
                  </div>
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                  <div className="divide-y divide-slate-100 border-t border-slate-200/50">
                    {group.permissions.map((perm) => (
                      <div key={perm.key} className="p-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-slate-50/10 transition-colors">
                        <div className="space-y-0.5">
                          <span className="text-xs font-semibold text-slate-700 block">{perm.description}</span>
                          <span className="text-[9px] font-mono text-slate-400 bg-slate-50 border border-slate-200/60 px-1.5 py-0.5 rounded inline-block">
                            {perm.key}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-semibold mr-1">Granted to:</span>
                          {roles.map((role) => {
                            const hasPerm = role.permissions.includes(perm.key) || role.permissions.includes('*');
                            if (!hasPerm) return null;
                            return (
                              <span
                                key={role.id}
                                className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded border ${
                                  role.key === 'SUPER_ADMIN'
                                    ? 'bg-slate-100/60 text-slate-700 border-slate-200'
                                    : 'bg-slate-50 text-slate-500 border-slate-200/40'
                                }`}
                              >
                                {role.name}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
