import { useState } from 'react'
import { GitFork } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'

export interface SyncFromGitHubModalProps {
  isOpen: boolean
  onClose: () => void
  onSync?: (org: string, repo: string) => void
  organizations?: string[]
  repositories?: string[]
}

/** Origin-inspired "Sync from GitHub" modal: explicit source-of-truth copy. */
export function SyncFromGitHubModal({
  isOpen,
  onClose,
  onSync,
  organizations = [],
  repositories = [],
}: SyncFromGitHubModalProps) {
  const [org, setOrg] = useState(organizations[0] || '')
  const [repo, setRepo] = useState(repositories[0] || '')

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Sync from GitHub"
      description="Refweir keeps a mirror; GitHub stays the source."
      maxWidth="md"
    >
      <div className="origin-root space-y-4 p-4">
        <div className="space-y-1.5">
          <label htmlFor="sync-org" className="block text-xs font-medium text-text-1">Organization</label>
          <select
            id="sync-org"
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            className="origin-input w-full"
          >
            {organizations.length === 0 ? <option value="">No connected GitHub organizations</option> :
              organizations.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sync-repo" className="block text-xs font-medium text-text-1">Repository</label>
          <select
            id="sync-repo"
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            className="origin-input w-full"
          >
            {repositories.length === 0 ? <option value="">No repositories available to sync</option> :
              repositories.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="flex items-start gap-2 rounded-md border border-hairline bg-raised px-3 py-2 text-[11px] text-text-2">
          <GitFork className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Git history, branches, and tags sync. GitHub Issues and Actions stay on GitHub.</span>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="origin-btn-outline">Cancel</button>
          <button
            type="button"
            disabled={!org || !repo}
            onClick={() => { onSync?.(org, repo); onClose() }}
            className="origin-btn-solid disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Sync
          </button>
        </div>
      </div>
    </Dialog>
  )
}
