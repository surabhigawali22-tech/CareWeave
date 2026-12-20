import { useMemo, useState } from 'react';
import { Plus, SlidersHorizontal, Search, AlertCircle, Boxes, PackageCheck, Lock, ArrowDownToLine } from 'lucide-react';
import { Card, StatCard } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge, CategoryBadge } from '../components/ui/Badge.jsx';
import { StockSplitBar } from '../components/ui/ProgressBar.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { NEED_CATEGORIES } from '../data/catalog.js';
import { formatRelativeTime } from '../utils/formatters.js';

export function InventoryPage({ snapshot, onAddStock, onSetStockTotal }) {
  const { ledger } = snapshot;
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Modal state for adding stock or adjusting total
  const [modalMode, setModalMode] = useState(null); // 'add' | 'adjust' | null
  const [activeItem, setActiveItem] = useState(null);
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledger.items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q && !item.label.toLowerCase().includes(q) && !item.categoryLabel.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [ledger.items, categoryFilter, search]);

  const openAddModal = (item = null) => {
    setActiveItem(item || ledger.items[0]);
    setModalMode('add');
    setAmountInput('5');
    setNoteInput('');
    setError('');
  };

  const openAdjustModal = (item) => {
    setActiveItem(item);
    setModalMode('adjust');
    setAmountInput(String(item.totalReceived));
    setNoteInput('');
    setError('');
  };

  const closeModal = () => {
    setModalMode(null);
    setActiveItem(null);
    setAmountInput('');
    setNoteInput('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeItem) return;
    setError('');
    setSubmitting(true);

    try {
      const numeric = Number(amountInput);
      if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) {
        throw new Error('Please enter a valid whole number.');
      }

      if (modalMode === 'add') {
        await onAddStock(activeItem.key, numeric, noteInput);
      } else {
        await onSetStockTotal(activeItem.key, numeric, noteInput);
      }
      closeModal();
    } catch (err) {
      setError(err.message || 'Unable to update inventory.');
    } finally {
      setSubmitting(false);
    }
  };

  const lowOrOutCount = ledger.items.filter((i) => i.isLow || i.isOut).length;

  return (
    <div className="space-y-6 animate-cw-in">
      {/* Ledger Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Donated Stock"
          value={ledger.totals.totalReceived}
          sublabel="Available + Reserved + Delivered"
          icon={Boxes}
          tone="slate"
        />
        <StatCard
          label="Available to Allocate"
          value={ledger.totals.available}
          sublabel={`${lowOrOutCount} item${lowOrOutCount === 1 ? '' : 's'} low or depleted`}
          icon={ArrowDownToLine}
          tone="teal"
        />
        <StatCard
          label="Reserved in Plans"
          value={ledger.totals.reserved}
          sublabel="Held for active undelivered packages"
          icon={Lock}
          tone="amber"
        />
        <StatCard
          label="Delivered Units"
          value={ledger.totals.delivered}
          sublabel="Finalized via completed/partial deliveries"
          icon={PackageCheck}
          tone="forest"
        />
      </div>

      {/* Controls */}
      <Card padding="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Categories' },
              ...NEED_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  categoryFilter === tab.id
                    ? 'bg-[#1A3C34] text-white'
                    : 'bg-[#F3F0EA] text-[#4F5A55] hover:bg-[#E7E2D8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8580]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item..."
                className="w-48 rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] py-2 pl-9 pr-3 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
              />
            </div>

            <Button variant="primary" onClick={() => openAddModal()}>
              <Plus className="h-4 w-4" />
              Add Donated Stock
            </Button>
          </div>
        </div>
      </Card>

      {/* Inventory Table */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4DFD5] bg-[#FAF8F4] text-[11px] font-semibold uppercase tracking-wider text-[#64706A]">
                <th className="px-5 py-3.5">Item</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-4 py-3.5 text-right">Available</th>
                <th className="px-4 py-3.5 text-right">Reserved</th>
                <th className="px-4 py-3.5 text-right">Delivered</th>
                <th className="px-4 py-3.5 w-44">Stock Allocation</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8DF]">
              {filteredItems.map((item) => (
                <tr key={item.key} className="hover:bg-[#FAF8F4]/70 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-[#1D2421]">{item.label}</span>
                      {item.isOut ? (
                        <Badge className="bg-[#FCECE9] text-[#A23525] border-[#F3CCC5]">
                          Depleted
                        </Badge>
                      ) : item.isLow ? (
                        <Badge className="bg-[#FEF5E4] text-[#925808] border-[#F5DFB5]">
                          Low
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#7B8580]">
                      Unit: {item.unit} · Updated {formatRelativeTime(item.updatedAt)}
                    </p>
                  </td>

                  <td className="px-4 py-4">
                    <CategoryBadge categoryId={item.category} />
                  </td>

                  <td className="px-4 py-4 text-right font-semibold text-sm text-[#1D2421] tabular-nums">
                    {item.totalReceived}
                  </td>
                  <td className="px-4 py-4 text-right font-bold text-sm text-[#2B7A78] tabular-nums">
                    {item.available}
                  </td>
                  <td className="px-4 py-4 text-right font-medium text-sm text-[#6B5B28] tabular-nums">
                    {item.reserved}
                  </td>
                  <td className="px-4 py-4 text-right font-medium text-sm text-[#1A3C34] tabular-nums">
                    {item.delivered}
                  </td>

                  <td className="px-4 py-4">
                    <StockSplitBar
                      available={item.available}
                      reserved={item.reserved}
                      delivered={item.delivered}
                    />
                  </td>

                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Button variant="soft" size="xs" onClick={() => openAddModal(item)}>
                        <Plus className="h-3 w-3" />
                        Add
                      </Button>
                      <Button variant="secondary" size="xs" onClick={() => openAdjustModal(item)}>
                        <SlidersHorizontal className="h-3 w-3" />
                        Adjust
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE8DF] bg-[#FAF8F4] px-5 py-3 text-xs text-[#5A6560]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#1A3C34]" /> Delivered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#2B7A78]" /> Reserved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#A8CFC9]" /> Available
            </span>
          </div>
          <span>Accounting invariant: Available + Reserved + Delivered = Total</span>
        </div>
      </Card>

      {/* Add / Adjust Modal */}
      <Modal
        open={Boolean(modalMode)}
        onClose={closeModal}
        title={modalMode === 'add' ? 'Add Donated Stock' : `Adjust Total Stock — ${activeItem?.label || ''}`}
        subtitle={
          modalMode === 'add'
            ? 'Record newly received donations. Added units immediately become available for allocation.'
            : 'Update the authoritative total donated count. Cannot drop below committed (reserved + delivered) stock.'
        }
        maxWidthClass="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="inventory-form" disabled={submitting}>
              {submitting
                ? 'Saving…'
                : modalMode === 'add'
                  ? 'Add Stock'
                  : 'Save Adjustment'}
            </Button>
          </>
        }
      >
        <form id="inventory-form" onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F0C4BC] bg-[#FDF2F0] px-3.5 py-2.5 text-sm text-[#922F20]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {modalMode === 'add' ? (
            <div>
              <label htmlFor="inv-item" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
                Supply Item
              </label>
              <select
                id="inv-item"
                value={activeItem?.key || ''}
                onChange={(e) => {
                  const found = ledger.byKey[e.target.value];
                  if (found) setActiveItem(found);
                }}
                className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
              >
                {ledger.items.map((i) => (
                  <option key={i.key} value={i.key}>
                    {i.label} ({i.available} available / {i.totalReceived} total)
                  </option>
                ))}
              </select>
            </div>
          ) : activeItem ? (
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] p-3 text-center">
              <div>
                <p className="text-[11px] text-[#64706A]">Reserved</p>
                <p className="font-semibold text-sm text-[#1D2421] tabular-nums">{activeItem.reserved}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64706A]">Delivered</p>
                <p className="font-semibold text-sm text-[#1A3C34] tabular-nums">{activeItem.delivered}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64706A]">Min Allowed</p>
                <p className="font-semibold text-sm text-[#925808] tabular-nums">{activeItem.committed}</p>
              </div>
            </div>
          ) : null}

          <div>
            <label htmlFor="inv-qty" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              {modalMode === 'add' ? 'Quantity to Add' : 'New Total Quantity'}
            </label>
            <input
              id="inv-qty"
              type="number"
              step="1"
              min={modalMode === 'add' ? 1 : activeItem?.committed ?? 0}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (error) setError('');
              }}
              className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-semibold text-[#1D2421] tabular-nums focus:border-[#2B7A78] focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="inv-note" className="block text-xs font-semibold uppercase tracking-wider text-[#5A6560]">
              Note (optional)
            </label>
            <input
              id="inv-note"
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={
                modalMode === 'add'
                  ? 'e.g., Community coat drive batch'
                  : 'e.g., Warehouse recount correction'
              }
              className="mt-1.5 w-full rounded-xl border border-[#DCD6CB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#1D2421] placeholder:text-[#8A938E] focus:border-[#2B7A78] focus:bg-white focus:outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
