import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  PenTool,
  Eraser,
  Trash2,
  Smile,
  Sparkles,
  RotateCcw,
  Calendar,
  Save,
  Eye,
} from 'lucide-react';
import { EMOJI_CATEGORIES, STICKERS } from '../lib/constants';
import { addDays, formatFullDate } from '../lib/timeUtils';

const DRAW_COLORS = [
  '#0f172a',
  '#2563eb',
  '#06b6d4',
  '#7c3aed',
  '#ec4899',
  '#ef4444',
  '#f59e0b',
  '#10b981',
];

const STICKER_CATS = ['All', 'Goals', 'Mood', 'Love', 'Lifestyle', 'Fun'];

export default function ThoughtsModal({
  ownerName,
  ownerId,
  initialDate,
  todayStr,
  thoughtsMap,
  onSaveThought,
  readOnly = false,
  onClose,
}) {
  const [date, setDate] = useState(initialDate || todayStr);
  const [pickerTab, setPickerTab] = useState('stickers'); // 'stickers' | 'emojis'
  const [emojiCat, setEmojiCat] = useState(0);
  const [stickerCat, setStickerCat] = useState('All');
  const [search, setSearch] = useState('');

  // Notepad state for current date
  const thoughtKey = `${ownerId}__${date}`;
  const existing = thoughtsMap[thoughtKey] || {
    id: thoughtKey,
    ownerId,
    date,
    text: '',
    drawingDataUrl: '',
    stickers: [],
    mood: '',
  };

  const [text, setText] = useState(existing.text || '');
  const [stickers, setStickers] = useState(existing.stickers || []);
  const [mood, setMood] = useState(existing.mood || '');
  const [savedNotice, setSavedNotice] = useState(false);

  // Canvas drawing state
  const canvasRef = useRef(null);
  const [drawMode, setDrawMode] = useState('pen'); // 'pen' | 'eraser'
  const [drawColor, setDrawColor] = useState('#2563eb');
  const [brushSize, setBrushSize] = useState(3);
  const [showCanvas, setShowCanvas] = useState(true);
  const isDrawingRef = useRef(false);
  const historyRef = useRef([]);
  const textareaRef = useRef(null);
  const lastLoadedKeyRef = useRef(null);

  // Load thought when date changes (also re-sync canvas if readonly partner data updates live)
  useEffect(() => {
    const entry = thoughtsMap[thoughtKey] || {
      text: '',
      drawingDataUrl: '',
      stickers: [],
      mood: '',
    };
    setText(entry.text || '');
    setStickers(Array.isArray(entry.stickers) ? entry.stickers : []);
    setMood(entry.mood || '');
    historyRef.current = [];
    lastLoadedKeyRef.current = thoughtKey;

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (entry.drawingDataUrl) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = entry.drawingDataUrl;
      }
    }
  }, [thoughtKey, readOnly ? existing.drawingDataUrl : '']);

  const persistCurrent = (override = {}) => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    const drawingDataUrl =
      override.drawingDataUrl !== undefined
        ? override.drawingDataUrl
        : canvas
        ? canvas.toDataURL('image/png')
        : existing.drawingDataUrl || '';

    onSaveThought({
      id: thoughtKey,
      ownerId,
      date,
      text: override.text !== undefined ? override.text : text,
      stickers: override.stickers !== undefined ? override.stickers : stickers,
      mood: override.mood !== undefined ? override.mood : mood,
      drawingDataUrl,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1400);
  };

  // Auto-save text changes gently
  const handleTextChange = (val) => {
    if (readOnly) return;
    setText(val);
    onSaveThought({
      id: thoughtKey,
      ownerId,
      date,
      text: val,
      stickers,
      mood,
      drawingDataUrl: canvasRef.current
        ? canvasRef.current.toDataURL('image/png')
        : existing.drawingDataUrl || '',
    });
  };

  const insertEmoji = (em) => {
    const el = textareaRef.current;
    if (el) {
      const start = el.selectionStart ?? text.length;
      const end = el.selectionEnd ?? text.length;
      const next = text.slice(0, start) + em + text.slice(end);
      handleTextChange(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + em.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      handleTextChange(text + em);
    }
  };

  const addSticker = (st) => {
    const next = [...stickers, { ...st, uid: `${st.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` }];
    setStickers(next);
    persistCurrent({ stickers: next });
  };

  const removeSticker = (uid) => {
    const next = stickers.filter((s) => s.uid !== uid);
    setStickers(next);
    persistCurrent({ stickers: next });
  };

  // Drawing pointer handlers
  const getCanvasPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyRef.current.push(canvas.toDataURL('image/png'));
    if (historyRef.current.length > 20) historyRef.current.shift();
    isDrawingRef.current = true;
    const ctx = canvas.getContext('2d');
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (drawMode === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = brushSize * 3.5;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = brushSize;
    }
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
  };

  const moveDraw = (e) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.globalCompositeOperation = 'source-over';
      persistCurrent({ drawingDataUrl: canvas.toDataURL('image/png') });
    }
  };

  const undoDraw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !historyRef.current.length) return;
    const prev = historyRef.current.pop();
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      persistCurrent({ drawingDataUrl: canvas.toDataURL('image/png') });
    };
    img.src = prev;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyRef.current.push(canvas.toDataURL('image/png'));
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    persistCurrent({ drawingDataUrl: '' });
  };

  const filteredStickers = STICKERS.filter((s) => {
    const catOk = stickerCat === 'All' || s.category === stickerCat;
    const searchOk = !search || s.label.toLowerCase().includes(search.toLowerCase());
    return catOk && searchOk;
  });

  const isToday = date === todayStr;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title" style={{ flexWrap: 'wrap' }}>
            <Sparkles size={20} color="#7c3aed" />
            <span>Thoughts of the Day — {ownerName}</span>
            {readOnly && (
              <span className="chip chip-purple" style={{ fontSize: 11 }}>
                <Eye size={12} /> View Only
              </span>
            )}
            {savedNotice && !readOnly && (
              <span className="chip chip-green" style={{ fontSize: 11 }}>
                Saved ✓
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setDate(addDays(date, -1))}
              title="Previous day"
            >
              <ChevronLeft size={15} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} color="#64748b" />
              <input
                type="date"
                className="input"
                style={{ padding: '5px 8px', fontSize: 12.5, width: 145 }}
                value={date}
                onChange={(e) => e.target.value && setDate(e.target.value)}
              />
            </div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setDate(addDays(date, 1))}
              title="Next day"
            >
              <ChevronRight size={15} />
            </button>
            {!isToday && (
              <button className="btn btn-primary btn-sm" onClick={() => setDate(todayStr)}>
                Today
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
              {formatFullDate(date)} {isToday ? '• Today (auto-saved)' : '• Past/Future Entry'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Mood:</span>
              {readOnly ? (
                <span style={{ fontSize: 18 }}>{mood || '—'}</span>
              ) : (
                ['😊', '🤩', '😌', '🎯', '🥰', '😴', '😤', '🥺'].map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setMood(m);
                      persistCurrent({ mood: m });
                    }}
                    style={{
                      border: mood === m ? '2px solid #7c3aed' : '1px solid #e2e8f0',
                      background: mood === m ? '#f5f3ff' : '#fff',
                      borderRadius: 8,
                      padding: '2px 6px',
                      fontSize: 16,
                    }}
                  >
                    {m}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className={`notepad-layout ${readOnly ? 'readonly' : ''}`}>
            {/* Left: Notepad + Drawing Canvas + Pinned Stickers */}
            <div className="notepad-paper">
              <textarea
                ref={textareaRef}
                className="notepad-textarea"
                readOnly={readOnly}
                placeholder={
                  readOnly
                    ? `No written thoughts from ${ownerName} on ${formatFullDate(date)} yet.`
                    : `Write your thoughts, memories, gratitude, or notes for ${formatFullDate(date)}… Click any emoji on the right to insert!`
                }
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
              />

              {/* Pinned Stickers Strip */}
              <div className="sticker-board">
                {stickers.length === 0 ? (
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>
                    {readOnly
                      ? 'No stickers added on this date.'
                      : 'Click any sticker from the right panel to decorate today’s page ✨'}
                  </span>
                ) : (
                  stickers.map((st) => (
                    <span
                      key={st.uid}
                      className="sticker-chip"
                      style={{ background: st.bg, color: st.color }}
                    >
                      <span>{st.emoji}</span>
                      <span>{st.label}</span>
                      {!readOnly && (
                        <button
                          onClick={() => removeSticker(st.uid)}
                          style={{
                            border: 'none',
                            background: 'rgba(0,0,0,0.2)',
                            color: '#fff',
                            borderRadius: 99,
                            width: 16,
                            height: 16,
                            fontSize: 10,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginLeft: 2,
                          }}
                          title="Remove sticker"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))
                )}
              </div>

              {/* Drawing Doodle Pad */}
              <div className="canvas-wrap">
                {!readOnly && (
                  <div className="draw-toolbar">
                    <button
                      className={`btn btn-xs ${drawMode === 'pen' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setDrawMode('pen')}
                    >
                      <PenTool size={13} /> Draw
                    </button>
                    <button
                      className={`btn btn-xs ${drawMode === 'eraser' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setDrawMode('eraser')}
                    >
                      <Eraser size={13} /> Eraser
                    </button>
                    <div style={{ display: 'flex', gap: 5, alignItems: 'center', marginLeft: 4 }}>
                      {DRAW_COLORS.map((c) => (
                        <div
                          key={c}
                          className={`color-swatch ${drawColor === c && drawMode === 'pen' ? 'active' : ''}`}
                          style={{ background: c }}
                          onClick={() => {
                            setDrawColor(c);
                            setDrawMode('pen');
                          }}
                        />
                      ))}
                    </div>
                    <select
                      className="select"
                      style={{ width: 82, padding: '3px 6px', fontSize: 11.5 }}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                    >
                      <option value={2}>Thin</option>
                      <option value={3}>Normal</option>
                      <option value={6}>Bold</option>
                      <option value={10}>Marker</option>
                    </select>
                    <button className="btn btn-outline btn-xs" onClick={undoDraw} title="Undo stroke">
                      <RotateCcw size={13} />
                    </button>
                    <button className="btn btn-outline btn-xs" onClick={clearCanvas} title="Clear drawing">
                      <Trash2 size={13} /> Clear
                    </button>
                    <button
                      className="btn btn-ghost btn-xs"
                      style={{ marginLeft: 'auto' }}
                      onClick={() => setShowCanvas((v) => !v)}
                    >
                      {showCanvas ? 'Hide Pad' : 'Show Pad'}
                    </button>
                  </div>
                )}

                {readOnly && (
                  <div className="draw-toolbar" style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                    <Eye size={13} />
                    <span>{existing.drawingDataUrl ? 'Drawing / Doodle' : 'No drawing saved on this date'}</span>
                  </div>
                )}

                {showCanvas && (!readOnly || existing.drawingDataUrl) && (
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={210}
                    style={{
                      width: '100%',
                      height: 210,
                      display: 'block',
                      cursor: readOnly ? 'default' : drawMode === 'eraser' ? 'cell' : 'crosshair',
                      touchAction: readOnly ? 'auto' : 'none',
                      pointerEvents: readOnly ? 'none' : 'auto',
                      backgroundImage:
                        'radial-gradient(#e2e8f0 1px, transparent 1px)',
                      backgroundSize: '18px 18px',
                    }}
                    onPointerDown={startDraw}
                    onPointerMove={moveDraw}
                    onPointerUp={endDraw}
                    onPointerLeave={endDraw}
                  />
                )}
              </div>
            </div>

            {/* Right: Stickers & All Emojis Picker (hidden in View-Only mode) */}
            {!readOnly && <div
              style={{
                border: '1.5px solid #e2e8f0',
                borderRadius: 14,
                padding: 12,
                background: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div className="segmented" style={{ width: '100%' }}>
                <button
                  style={{ flex: 1 }}
                  className={pickerTab === 'stickers' ? 'active' : ''}
                  onClick={() => setPickerTab('stickers')}
                >
                  <Sparkles size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                  Stickers ({STICKERS.length})
                </button>
                <button
                  style={{ flex: 1 }}
                  className={pickerTab === 'emojis' ? 'active' : ''}
                  onClick={() => setPickerTab('emojis')}
                >
                  <Smile size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                  All Emojis
                </button>
              </div>

              {pickerTab === 'stickers' ? (
                <>
                  <input
                    className="input"
                    style={{ padding: '7px 10px', fontSize: 12.5 }}
                    placeholder="Search stickers..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {STICKER_CATS.map((cat) => (
                      <button
                        key={cat}
                        className={`btn btn-xs ${stickerCat === cat ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setStickerCat(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div className="sticker-picker-grid">
                    {filteredStickers.map((st) => (
                      <button
                        key={st.id}
                        className="sticker-pick-btn"
                        style={{ background: st.bg, color: st.color }}
                        onClick={() => addSticker(st)}
                      >
                        <span style={{ fontSize: 18 }}>{st.emoji}</span>
                        <span>{st.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {EMOJI_CATEGORIES.map((cat, idx) => (
                      <button
                        key={cat.name}
                        className={`btn btn-xs ${emojiCat === idx ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setEmojiCat(idx)}
                        title={cat.name}
                      >
                        {cat.icon}
                      </button>
                    ))}
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b' }}>
                    {EMOJI_CATEGORIES[emojiCat].name}
                  </div>
                  <div className="emoji-grid">
                    {EMOJI_CATEGORIES[emojiCat].emojis.map((em, i) => (
                      <button
                        key={`${emojiCat}-${i}`}
                        className="emoji-btn"
                        onClick={() => insertEmoji(em)}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>}
          </div>
        </div>

        <div className="modal-footer">
          <span style={{ fontSize: 12, color: '#64748b', marginRight: 'auto' }}>
            {readOnly
              ? `Viewing ${ownerName}'s saved daily notebook (read-only). Use the date arrows above to browse past days.`
              : 'Every date keeps its own notes, drawing & stickers. Tomorrow opens fresh and blank!'}
          </span>
          {!readOnly && (
            <button className="btn btn-primary" onClick={() => persistCurrent()}>
              <Save size={15} /> Save Entry
            </button>
          )}
          <button className="btn btn-outline" onClick={onClose}>
            {readOnly ? 'Close' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
