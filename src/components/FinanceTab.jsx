import React, { useMemo, useState } from 'react';
import {
  Wallet,
  Plus,
  ChevronLeft,
  ChevronRight,
  Trash2,
  CheckCircle2,
  CalendarPlus,
  Users,
  ArrowDownCircle,
  ArrowUpCircle,
} from 'lucide-react';
import { FINANCE_CATEGORIES, USERS, getPartnerId } from '../lib/constants';
import { calculateSplitDayBalance, formatFullDate, getNowInTimezone } from '../lib/timeUtils';

function shiftYearMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function formatYearMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dt);
}

function sumByCurrency(entries) {
  const res = {
    AED: { spent: 0, saved: 0 },
    INR: { spent: 0, saved: 0 },
  };
  for (const e of entries) {
    const cur = e.currency === 'INR' ? 'INR' : 'AED';
    const amt = Number(e.amount) || 0;
    if (e.type === 'saved') res[cur].saved += amt;
    else res[cur].spent += amt;
  }
  return res;
}

export default function FinanceTab({
  currentUserId,
  profiles,
  financeEntries,
  splitDays,
  nowDate,
  onAddFinanceEntry,
  onDeleteFinanceEntry,
  onCreateSplitDay,
  onAddSplitExpense,
  onDeleteSplitExpense,
  onToggleSplitPaid,
  onDeleteSplitDay,
}) {
  const todayStr = getNowInTimezone(profiles[currentUserId].timezone, nowDate).dateStr;
  const currentYm = todayStr.slice(0, 7);

  const [selectedYm, setSelectedYm] = useState(currentYm);
  const selectedYear = selectedYm.slice(0, 4);

  // Add finance form
  const [entryPerson, setEntryPerson] = useState(currentUserId);
  const [entryType, setEntryType] = useState('spent');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryCurrency, setEntryCurrency] = useState(currentUserId === 'shlok' ? 'AED' : 'INR');
  const [entryCategory, setEntryCategory] = useState(FINANCE_CATEGORIES[0]);
  const [entryDesc, setEntryDesc] = useState('');
  const [entryDate, setEntryDate] = useState(todayStr);

  // Split day creation
  const [newTileDate, setNewTileDate] = useState(todayStr);
  const [newTileTitle, setNewTileTitle] = useState('');
  const [newTileCurrency, setNewTileCurrency] = useState('AED');
  const [showPaidTiles, setShowPaidTiles] = useState(false);

  // Logged-in person's table MUST appear first by default!
  const tableOrder = useMemo(
    () => [currentUserId, getPartnerId(currentUserId)],
    [currentUserId]
  );

  const handleAddEntry = (e) => {
    e.preventDefault();
    const num = Number(entryAmount);
    if (!num || num <= 0) return;
    onAddFinanceEntry({
      ownerId: entryPerson,
      type: entryType,
      amount: Math.round(num * 100) / 100,
      currency: entryCurrency,
      category: entryCategory,
      description: entryDesc.trim(),
      date: entryDate,
    });
    setEntryAmount('');
    setEntryDesc('');
  };

  const handleCreateTile = (e) => {
    e.preventDefault();
    if (!newTileDate) return;
    onCreateSplitDay({
      date: newTileDate,
      title: newTileTitle.trim(),
      currency: newTileCurrency,
      createdBy: currentUserId,
    });
    setNewTileTitle('');
  };

  const unpaidTiles = splitDays
    .filter((sd) => !sd.isPaid)
    .sort((a, b) => b.date.localeCompare(a.date));
  const paidTiles = splitDays
    .filter((sd) => sd.isPaid)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header & Month Navigator */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wallet size={22} color="#059669" />
            <span>Finance & Split Days</span>
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>
            Track spent (red) and saved (green) amounts monthly & yearly, and split expenses in AED or INR.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => setSelectedYm(shiftYearMonth(selectedYm, -1))}
            title="Previous month"
          >
            <ChevronLeft size={16} /> Prev Month
          </button>
          <span
            className="chip chip-blue"
            style={{ fontSize: 13, padding: '6px 14px', minWidth: 155, justifyContent: 'center' }}
          >
            {formatYearMonth(selectedYm)}
          </span>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => setSelectedYm(shiftYearMonth(selectedYm, 1))}
            title="Next month"
          >
            Next <ChevronRight size={16} />
          </button>
          {selectedYm !== currentYm && (
            <button className="btn btn-primary btn-sm" onClick={() => setSelectedYm(currentYm)}>
              Current
            </button>
          )}
        </div>
      </div>

      {/* Add Finance Entry Form */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>
          <Plus size={18} color="#2563eb" /> Add Finance Entry
        </div>
        <form onSubmit={handleAddEntry} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10, alignItems: 'end' }}>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Person</label>
            <select className="select" value={entryPerson} onChange={(e) => setEntryPerson(e.target.value)}>
              <option value="prachi">Prachi Kadam</option>
              <option value="shlok">Shlok Raskar</option>
            </select>
          </div>

          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Type</label>
            <div className="segmented" style={{ width: '100%' }}>
              <button
                type="button"
                style={{ flex: 1, color: entryType === 'spent' ? '#dc2626' : '#475569' }}
                className={entryType === 'spent' ? 'active' : ''}
                onClick={() => setEntryType('spent')}
              >
                Spent
              </button>
              <button
                type="button"
                style={{ flex: 1, color: entryType === 'saved' ? '#059669' : '#475569' }}
                className={entryType === 'saved' ? 'active' : ''}
                onClick={() => setEntryType('saved')}
              >
                Saved
              </button>
            </div>
          </div>

          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input"
              placeholder="0.00"
              value={entryAmount}
              onChange={(e) => setEntryAmount(e.target.value)}
              required
            />
          </div>

          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Currency</label>
            <select className="select" value={entryCurrency} onChange={(e) => setEntryCurrency(e.target.value)}>
              <option value="AED">AED</option>
              <option value="INR">INR</option>
            </select>
          </div>

          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Category</label>
            <select className="select" value={entryCategory} onChange={(e) => setEntryCategory(e.target.value)}>
              {FINANCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Date</label>
            <input type="date" className="input" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
          </div>

          <div className="field-group fin-desc-field" style={{ marginBottom: 0 }}>
            <label className="field-label">Description</label>
            <input
              className="input"
              placeholder="e.g., Coffee, Salary, Rent, Books"
              value={entryDesc}
              onChange={(e) => setEntryDesc(e.target.value)}
            />
          </div>

          <button type="submit" className={`btn ${entryType === 'saved' ? 'btn-success' : 'btn-danger'}`} style={{ height: 41 }}>
            <Plus size={16} /> Add {entryType === 'saved' ? 'Saved' : 'Spent'}
          </button>
        </form>
      </div>

      {/* Two Personal Finance Tables (Logged-in User First!) */}
      <div className="finance-tables-grid">
        {tableOrder.map((personId, idx) => {
          const allMine = financeEntries.filter((f) => f.ownerId === personId);
          const monthEntries = allMine
            .filter((f) => f.date.startsWith(selectedYm))
            .sort((a, b) => b.date.localeCompare(a.date));
          const yearEntries = allMine.filter((f) => f.date.startsWith(selectedYear));

          const monthSum = sumByCurrency(monthEntries);
          const yearSum = sumByCurrency(yearEntries);

          return (
            <div key={personId} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div className="card-title">
                  <div
                    className="user-avatar"
                    style={{
                      background:
                        personId === 'prachi'
                          ? 'linear-gradient(135deg,#7c3aed,#ec4899)'
                          : 'linear-gradient(135deg,#2563eb,#06b6d4)',
                    }}
                  >
                    {USERS[personId].initials}
                  </div>
                  <span>{USERS[personId].name}'s Finance</span>
                  {idx === 0 && (
                    <span className="chip chip-blue" style={{ fontSize: 11 }}>
                      Your Table
                    </span>
                  )}
                </div>
                <span className="chip">{monthEntries.length} entries in {formatYearMonth(selectedYm)}</span>
              </div>

              {/* Monthly & Yearly Totals */}
              <div className="fin-summary-grid">
                <div className="fin-summary-box">
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 6 }}>
                    {formatYearMonth(selectedYm)} (Monthly)
                  </div>
                  {['AED', 'INR'].map((cur) => {
                    const s = monthSum[cur];
                    if (s.spent === 0 && s.saved === 0 && cur !== (personId === 'shlok' ? 'AED' : 'INR')) {
                      return null;
                    }
                    return (
                      <div key={cur} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 3, flexWrap: 'wrap', gap: 8 }}>
                        <strong>{cur}</strong>
                        <span className="amt-spent">Spent: {s.spent.toFixed(2)}</span>
                        <span className="amt-saved">Saved: {s.saved.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="fin-summary-box">
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 6 }}>
                    Year {selectedYear} (Yearly Total)
                  </div>
                  {['AED', 'INR'].map((cur) => {
                    const s = yearSum[cur];
                    if (s.spent === 0 && s.saved === 0 && cur !== (personId === 'shlok' ? 'AED' : 'INR')) {
                      return null;
                    }
                    return (
                      <div key={cur} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 3, flexWrap: 'wrap', gap: 8 }}>
                        <strong>{cur}</strong>
                        <span className="amt-spent">Spent: {s.spent.toFixed(2)}</span>
                        <span className="amt-saved">Saved: {s.saved.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="fin-table-wrap">
                <table className="fin-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Amount</th>
                      <th style={{ width: 52 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthEntries.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>
                          No entries for {USERS[personId].shortName} in {formatYearMonth(selectedYm)}.
                        </td>
                      </tr>
                    ) : (
                      monthEntries.map((entry) => (
                        <tr key={entry.id}>
                          <td style={{ whiteSpace: 'nowrap', color: '#475569' }}>{entry.date}</td>
                          <td>
                            {entry.type === 'saved' ? (
                              <span className="chip chip-green" style={{ fontSize: 11 }}>
                                <ArrowUpCircle size={12} /> Saved
                              </span>
                            ) : (
                              <span className="chip chip-red" style={{ fontSize: 11 }}>
                                <ArrowDownCircle size={12} /> Spent
                              </span>
                            )}
                          </td>
                          <td>{entry.category}</td>
                          <td style={{ color: '#475569' }}>{entry.description || '—'}</td>
                          <td className={entry.type === 'saved' ? 'amt-saved' : 'amt-spent'}>
                            {entry.type === 'saved' ? '+' : '-'}
                            {Number(entry.amount).toFixed(2)} {entry.currency}
                          </td>
                          <td>
                            <button
                              className="btn btn-ghost btn-xs"
                              style={{ color: '#dc2626' }}
                              onClick={() => onDeleteFinanceEntry(entry.id)}
                              title="Delete entry"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* ==================== SPLIT DAYS SECTION ==================== */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <div className="card-title">
              <Users size={20} color="#7c3aed" /> Split Days (Shared Expense Tiles)
            </div>
            <p style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Create a tile for any date, pick AED or INR, add expenses & auto-calculate who has to pay whom. Unpaid balances show on both personal tabs!
            </p>
          </div>
          {paidTiles.length > 0 && (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setShowPaidTiles((v) => !v)}
            >
              {showPaidTiles ? 'Hide' : 'Show'} Settled History ({paidTiles.length})
            </button>
          )}
        </div>

        {/* Create new day tile */}
        <form
          onSubmit={handleCreateTile}
          style={{
            background: '#f8fafc',
            border: '1.5px dashed #cbd5e1',
            borderRadius: 14,
            padding: 14,
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            alignItems: 'end',
            marginBottom: 16,
          }}
        >
          <div className="field-group" style={{ marginBottom: 0, width: 155 }}>
            <label className="field-label">Select Date</label>
            <input type="date" className="input" value={newTileDate} onChange={(e) => setNewTileDate(e.target.value)} required />
          </div>
          <div className="field-group" style={{ marginBottom: 0, flex: 1, minWidth: 180 }}>
            <label className="field-label">Day Plan Title (Optional)</label>
            <input
              className="input"
              placeholder="e.g., Dinner Date, Dubai Mall, Weekend Trip"
              value={newTileTitle}
              onChange={(e) => setNewTileTitle(e.target.value)}
            />
          </div>
          <div className="field-group" style={{ marginBottom: 0, width: 105 }}>
            <label className="field-label">Currency</label>
            <select className="select" value={newTileCurrency} onChange={(e) => setNewTileCurrency(e.target.value)}>
              <option value="AED">AED</option>
              <option value="INR">INR</option>
            </select>
          </div>
          <button type="submit" className="btn btn-purple" style={{ height: 41 }}>
            <CalendarPlus size={16} /> Create Day Tile
          </button>
        </form>

        {/* Active Unpaid Split Day Tiles */}
        {unpaidTiles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8', fontSize: 13.5 }}>
            All split days are settled! Pick a date above to create a new split tile.
          </div>
        ) : (
          <div className="split-tiles-grid">
            {unpaidTiles.map((tile) => (
              <SplitDayTileCard
                key={tile.id}
                tile={tile}
                onAddExpense={(exp) => onAddSplitExpense(tile.id, exp)}
                onDeleteExpense={(expId) => onDeleteSplitExpense(tile.id, expId)}
                onTogglePaid={() => onToggleSplitPaid(tile.id)}
                onDeleteTile={() => onDeleteSplitDay(tile.id)}
              />
            ))}
          </div>
        )}

        {/* Paid / Settled History */}
        {showPaidTiles && paidTiles.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginBottom: 10 }}>
              Settled / Paid Split Days (hidden from pending alerts)
            </div>
            <div className="split-tiles-grid">
              {paidTiles.map((tile) => (
                <SplitDayTileCard
                  key={tile.id}
                  tile={tile}
                  onAddExpense={(exp) => onAddSplitExpense(tile.id, exp)}
                  onDeleteExpense={(expId) => onDeleteSplitExpense(tile.id, expId)}
                  onTogglePaid={() => onToggleSplitPaid(tile.id)}
                  onDeleteTile={() => onDeleteSplitDay(tile.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SplitDayTileCard({ tile, onAddExpense, onDeleteExpense, onTogglePaid, onDeleteTile }) {
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [paidBy, setPaidBy] = useState('shlok');
  const [splitType, setSplitType] = useState('equal'); // 'equal' | 'shlok' | 'prachi'

  const bal = calculateSplitDayBalance(tile);
  const totalSpent = (tile.expenses || []).reduce((acc, x) => acc + (Number(x.amount) || 0), 0);

  const submitExp = (e) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!amt || amt <= 0) return;
    onAddExpense({
      title: expTitle.trim() || 'Expense',
      amount: Math.round(amt * 100) / 100,
      paidBy,
      splitType,
    });
    setExpTitle('');
    setExpAmount('');
  };

  const splitLabel = (st) => {
    if (st === 'equal') return 'Split equally';
    if (st === 'shlok') return 'Full to Shlok';
    return 'Full to Prachi';
  };

  return (
    <div className={`split-tile ${tile.isPaid ? 'paid' : ''}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span>{formatFullDate(tile.date)}</span>
            <span className="chip chip-cyan" style={{ fontSize: 11 }}>{tile.currency}</span>
            {tile.isPaid && <span className="chip chip-green" style={{ fontSize: 11 }}>Paid ✓</span>}
          </div>
          {tile.title && <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>{tile.title}</div>}
        </div>
        <button
          className="btn btn-ghost btn-xs"
          style={{ color: '#dc2626' }}
          onClick={onDeleteTile}
          title="Delete day tile"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Balance Summary */}
      <div className={`split-balance-box ${bal.isSettled || tile.isPaid ? 'settled' : 'owed'}`}>
        <span>
          {tile.isPaid
            ? `Settled & Paid (${tile.date})`
            : bal.isSettled
            ? 'Evenly settled — nobody owes anything'
            : `${USERS[bal.from].shortName} has to pay ${USERS[bal.to].shortName} ${bal.amount.toFixed(2)} ${tile.currency}`}
        </span>
        <button
          className={`btn btn-xs ${tile.isPaid ? 'btn-outline' : 'btn-success'}`}
          onClick={onTogglePaid}
        >
          <CheckCircle2 size={12} /> {tile.isPaid ? 'Reopen' : 'Mark Paid'}
        </button>
      </div>

      {/* Expense Items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {(tile.expenses || []).length === 0 ? (
          <div style={{ fontSize: 12.5, color: '#94a3b8', padding: '6px 2px' }}>
            No expenses added yet.
          </div>
        ) : (
          tile.expenses.map((exp) => (
            <div
              key={exp.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '7px 10px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 9,
                fontSize: 12.5,
                gap: 8,
              }}
            >
              <div>
                <strong>{exp.title}</strong>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>
                  Paid by <strong>{USERS[exp.paidBy].shortName}</strong> • {splitLabel(exp.splitType)}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <strong>
                  {Number(exp.amount).toFixed(2)} {tile.currency}
                </strong>
                {!tile.isPaid && (
                  <button
                    className="btn btn-ghost btn-xs"
                    style={{ color: '#dc2626' }}
                    onClick={() => onDeleteExpense(exp.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
        {totalSpent > 0 && (
          <div style={{ fontSize: 12, color: '#64748b', textAlign: 'right', fontWeight: 600 }}>
            Total for day: {totalSpent.toFixed(2)} {tile.currency}
          </div>
        )}
      </div>

      {/* Add expense inside tile */}
      {!tile.isPaid && (
        <form onSubmit={submitExp} style={{ display: 'flex', flexDirection: 'column', gap: 7, borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
          <div className="form-grid-2" style={{ gap: 7 }}>
            <input
              className="input"
              style={{ padding: '7px 9px', fontSize: 12.5 }}
              placeholder="Item (e.g., Dinner)"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
            />
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input"
              style={{ padding: '7px 9px', fontSize: 12.5 }}
              placeholder={`Amount (${tile.currency})`}
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              required
            />
          </div>
          <div className="form-grid-2" style={{ gap: 7 }}>
            <select
              className="select"
              style={{ padding: '7px 9px', fontSize: 12.5 }}
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
            >
              <option value="shlok">Paid by: Shlok</option>
              <option value="prachi">Paid by: Prachi</option>
            </select>
            <select
              className="select"
              style={{ padding: '7px 9px', fontSize: 12.5 }}
              value={splitType}
              onChange={(e) => setSplitType(e.target.value)}
            >
              <option value="equal">Split Equally</option>
              <option value="shlok">Full amount to Shlok</option>
              <option value="prachi">Full amount to Prachi</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} /> Add Expense to Tile
          </button>
        </form>
      )}
    </div>
  );
}
