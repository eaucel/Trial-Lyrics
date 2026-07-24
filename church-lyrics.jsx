import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, X, Music2, Pencil, Trash2, ChevronLeft, Check, ListMusic, Lock, LockOpen } from 'lucide-react';

const CATEGORIES = ['Worship', 'Praise', 'Hymn', 'Youth', 'Christmas', 'Other'];
const LANGUAGES = ['English', 'Tagalog', 'Bilingual'];
const ADMIN_PIN = '0226';

const CAT_COLORS = {
  Worship: { bg: '#EEEDFE', text: '#3C3489', border: '#AFA9EC' },
  Praise: { bg: '#FAEEDA', text: '#854F0B', border: '#EF9F27' },
  Hymn: { bg: '#E1F5EE', text: '#085041', border: '#5DCAA5' },
  Youth: { bg: '#FBEAF0', text: '#72243E', border: '#ED93B1' },
  Christmas: { bg: '#EAF3DE', text: '#27500A', border: '#97C459' },
  Other: { bg: '#F1EFE8', text: '#444441', border: '#B4B2A9' },
};

const LANG_COLORS = {
  English: { bg: '#E6F1FB', text: '#0C447C' },
  Tagalog: { bg: '#FAECE7', text: '#993C1D' },
  Bilingual: { bg: '#FBEAF0', text: '#993556' },
};

function Badge({ label, colors }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', fontSize: 11, fontWeight: 500,
      padding: '3px 9px', borderRadius: 20, background: colors.bg, color: colors.text,
      whiteSpace: 'nowrap'
    }}>{label}</span>
  );
}

export default function ChurchLyricsApp() {
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list');
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [formData, setFormData] = useState({ title: '', artist: '', category: 'Worship', language: 'English', lyrics: '' });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => { loadSongs(); }, []);

  async function loadSongs() {
    setLoading(true);
    try {
      const result = await window.storage.list('song:', true);
      if (result && result.keys && result.keys.length > 0) {
        const loaded = [];
        for (const key of result.keys) {
          try {
            const item = await window.storage.get(key, true);
            if (item) loaded.push(JSON.parse(item.value));
          } catch (e) {}
        }
        loaded.sort((a, b) => a.title.localeCompare(b.title));
        setSongs(loaded);
      } else {
        setSongs([]);
      }
    } catch (e) {
      setSongs([]);
    }
    setLoading(false);
  }

  async function saveSong() {
    if (!formData.title.trim() || !formData.lyrics.trim()) {
      setError('Title and lyrics are required.');
      return;
    }
    const id = editingId || `song_${Date.now()}`;
    const song = { ...formData, id, updatedAt: new Date().toISOString() };
    try {
      await window.storage.set(`song:${id}`, JSON.stringify(song), true);
      setError('');
      await loadSongs();
      setView('list');
      setFormData({ title: '', artist: '', category: 'Worship', language: 'English', lyrics: '' });
      setEditingId(null);
    } catch (e) {
      setError('Could not save. Try again.');
    }
  }

  async function deleteSong(id) {
    try {
      await window.storage.delete(`song:${id}`, true);
      await loadSongs();
      setView('list');
    } catch (e) {}
  }

  function requireAdmin(action) {
    if (isAdmin) {
      action();
    } else {
      setPendingAction(() => action);
      setPinInput('');
      setPinError('');
      setShowPinPrompt(true);
    }
  }

  function submitPin() {
    if (pinInput === ADMIN_PIN) {
      setIsAdmin(true);
      setShowPinPrompt(false);
      if (pendingAction) pendingAction();
      setPendingAction(null);
    } else {
      setPinError('Mali ang PIN. Subukan ulit.');
    }
  }

  function startEdit(song) {
    setFormData({ title: song.title, artist: song.artist || '', category: song.category || 'Worship', language: song.language || 'English', lyrics: song.lyrics });
    setEditingId(song.id);
    setError('');
    setView('form');
  }

  function startNew() {
    setFormData({ title: '', artist: '', category: 'Worship', language: 'English', lyrics: '' });
    setEditingId(null);
    setError('');
    setView('form');
  }

  const filtered = useMemo(() => {
    return songs.filter(s => {
      const matchesSearch = !search.trim() ||
        s.title.toLowerCase().includes(search.toLowerCase()) ||
        (s.artist || '').toLowerCase().includes(search.toLowerCase()) ||
        s.lyrics.toLowerCase().includes(search.toLowerCase());
      const matchesCat = categoryFilter === 'All' || s.category === categoryFilter;
      const matchesLang = languageFilter === 'All' || s.language === languageFilter;
      return matchesSearch && matchesCat && matchesLang;
    });
  }, [songs, search, categoryFilter, languageFilter]);

  const selectedSong = songs.find(s => s.id === selectedId);

  const shell = {
    maxWidth: 480, margin: '0 auto', background: '#fff', minHeight: 520,
    borderRadius: 16, border: '1px solid #ECEAE3', overflow: 'hidden',
    fontFamily: 'var(--font-sans, -apple-system, sans-serif)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    position: 'relative'
  };

  const pillBtn = (active, accentBg, accentText) => ({
    padding: '5px 12px', borderRadius: 20, fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
    border: active ? '1px solid transparent' : '1px solid #E5E3DB',
    background: active ? accentBg : '#fff',
    color: active ? accentText : '#8A8880',
    transition: 'all 0.15s'
  });

  return (
    <div style={shell}>
      {view === 'list' && (
        <>
          <div style={{
            padding: '1.25rem 1.25rem 0.5rem', background: 'linear-gradient(180deg,#FAF9F6 0%,#fff 100%)',
            borderBottom: '1px solid #F0EEE7'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 10, background: '#3C3489',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <ListMusic size={18} color="#fff" />
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: 500, fontSize: 16, color: '#222' }}>Song library</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#9A988F' }}>{songs.length} song{songs.length !== 1 ? 's' : ''}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button onClick={() => { if (isAdmin) { setIsAdmin(false); } else { requireAdmin(() => {}); } }} title={isAdmin ? 'Admin mode on' : 'Admin login'} style={{
                  width: 34, height: 34, borderRadius: 10, border: '1px solid #E5E3DB',
                  background: isAdmin ? '#EAF3DE' : '#fff', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: isAdmin ? '#27500A' : '#8A8880'
                }}>
                  {isAdmin ? <LockOpen size={16} /> : <Lock size={16} />}
                </button>
                <button onClick={() => requireAdmin(startNew)} style={{
                  display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px',
                  border: 'none', borderRadius: 10, background: '#3C3489', color: '#fff',
                  cursor: 'pointer', fontSize: 13, fontWeight: 500
                }}>
                  <Plus size={15} /> Add
                </button>
              </div>
            </div>

            <div style={{ position: 'relative', marginBottom: 12 }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: '#B5B3AA' }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search songs, artist, or lyrics"
                style={{
                  width: '100%', height: 40, paddingLeft: 36, paddingRight: 12,
                  border: '1px solid #E5E3DB', borderRadius: 10, fontSize: 14, boxSizing: 'border-box',
                  outline: 'none', background: '#FAF9F6'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
              <button onClick={() => setCategoryFilter('All')} style={pillBtn(categoryFilter === 'All', '#222', '#fff')}>All</button>
              {CATEGORIES.map(cat => (
                <button key={cat} onClick={() => setCategoryFilter(cat)}
                  style={pillBtn(categoryFilter === cat, CAT_COLORS[cat].bg, CAT_COLORS[cat].text)}>{cat}</button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingBottom: 14 }}>
              <button onClick={() => setLanguageFilter('All')} style={pillBtn(languageFilter === 'All', '#222', '#fff')}>All languages</button>
              {LANGUAGES.map(lang => (
                <button key={lang} onClick={() => setLanguageFilter(lang)}
                  style={pillBtn(languageFilter === lang, LANG_COLORS[lang].bg, LANG_COLORS[lang].text)}>{lang}</button>
              ))}
            </div>
          </div>

          <div style={{ padding: '1rem 1.25rem 1.25rem' }}>
            {loading && <p style={{ color: '#9A988F', fontSize: 14, textAlign: 'center', padding: '2.5rem 0' }}>Loading songs…</p>}
            {!loading && filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem 0', color: '#B5B3AA' }}>
                <Music2 size={30} style={{ opacity: 0.5, marginBottom: 10 }} />
                <p style={{ fontSize: 14, margin: 0, color: '#9A988F' }}>
                  {songs.length === 0 ? 'No songs yet. Add your first one.' : 'No songs match your search.'}
                </p>
              </div>
            )}
            {!loading && filtered.map(song => {
              const cc = CAT_COLORS[song.category] || CAT_COLORS.Other;
              const lc = LANG_COLORS[song.language] || LANG_COLORS.English;
              return (
                <div key={song.id} onClick={() => { setSelectedId(song.id); setView('detail'); }} style={{
                  padding: '12px 14px', border: '1px solid #EFEDE6', borderRadius: 12,
                  marginBottom: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12,
                  transition: 'border-color 0.15s'
                }}>
                  <div style={{
                    width: 38, height: 38, minWidth: 38, borderRadius: 10, background: cc.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Music2 size={17} color={cc.text} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 500, fontSize: 14.5, color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{song.title}</p>
                    {song.artist && <p style={{ margin: '2px 0 6px', fontSize: 12.5, color: '#9A988F' }}>{song.artist}</p>}
                    <div style={{ display: 'flex', gap: 6, marginTop: song.artist ? 0 : 6 }}>
                      <Badge label={song.category} colors={cc} />
                      <Badge label={song.language || 'English'} colors={lc} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {view === 'detail' && selectedSong && (
        <>
          <div style={{
            padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            borderBottom: '1px solid #F0EEE7'
          }}>
            <button onClick={() => setView('list')} style={{
              display: 'flex', alignItems: 'center', gap: 4, border: 'none', background: 'none',
              cursor: 'pointer', fontSize: 14, color: '#3C3489', fontWeight: 500, padding: 0
            }}>
              <ChevronLeft size={18} /> Back
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => requireAdmin(() => startEdit(selectedSong))} style={{
                width: 32, height: 32, borderRadius: 8, border: '1px solid #E5E3DB', background: '#fff',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666'
              }}><Pencil size={15} /></button>
              <button onClick={() => requireAdmin(() => deleteSong(selectedSong.id))} style={{
                width: 32, height: 32, borderRadius: 8, border: '1px solid #F5D8D8', background: '#FCEBEB',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A32D2D'
              }}><Trash2 size={15} /></button>
            </div>
          </div>
          <div style={{ padding: '1.5rem 1.25rem' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 21, fontWeight: 500, color: '#222' }}>{selectedSong.title}</h2>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
              {selectedSong.artist && <span style={{ fontSize: 13, color: '#9A988F' }}>{selectedSong.artist}</span>}
              <Badge label={selectedSong.category} colors={CAT_COLORS[selectedSong.category] || CAT_COLORS.Other} />
              <Badge label={selectedSong.language || 'English'} colors={LANG_COLORS[selectedSong.language] || LANG_COLORS.English} />
            </div>
            <pre style={{
              whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 15.5, lineHeight: 1.85,
              margin: 0, color: '#333'
            }}>{selectedSong.lyrics}</pre>
          </div>
        </>
      )}

      {view === 'form' && (
        <>
          <div style={{
            padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            borderBottom: '1px solid #F0EEE7'
          }}>
            <button onClick={() => setView('list')} style={{
              display: 'flex', alignItems: 'center', gap: 4, border: 'none', background: 'none',
              cursor: 'pointer', fontSize: 14, color: '#8A8880', padding: 0
            }}>
              <X size={17} /> Cancel
            </button>
            <span style={{ fontWeight: 500, fontSize: 15, color: '#222' }}>{editingId ? 'Edit song' : 'Add song'}</span>
            <button onClick={saveSong} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
              border: 'none', borderRadius: 9, background: '#3C3489', color: '#fff', cursor: 'pointer',
              fontSize: 13, fontWeight: 500
            }}>
              <Check size={14} /> Save
            </button>
          </div>
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {error && (
              <p style={{ color: '#A32D2D', fontSize: 13, margin: 0, background: '#FCEBEB', padding: '8px 12px', borderRadius: 8 }}>{error}</p>
            )}
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 500, color: '#8A8880', marginBottom: 5, display: 'block' }}>Song title</label>
              <input
                placeholder="e.g. Great Are You Lord"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E3DB', borderRadius: 9, fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 500, color: '#8A8880', marginBottom: 5, display: 'block' }}>Artist / composer</label>
              <input
                placeholder="Optional"
                value={formData.artist}
                onChange={e => setFormData({ ...formData, artist: e.target.value })}
                style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E3DB', borderRadius: 9, fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12.5, fontWeight: 500, color: '#8A8880', marginBottom: 5, display: 'block' }}>Category</label>
                <select
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  style={{ width: '100%', height: 40, padding: '0 10px', border: '1px solid #E5E3DB', borderRadius: 9, fontSize: 14, boxSizing: 'border-box', outline: 'none', background: '#fff' }}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12.5, fontWeight: 500, color: '#8A8880', marginBottom: 5, display: 'block' }}>Language</label>
                <select
                  value={formData.language}
                  onChange={e => setFormData({ ...formData, language: e.target.value })}
                  style={{ width: '100%', height: 40, padding: '0 10px', border: '1px solid #E5E3DB', borderRadius: 9, fontSize: 14, boxSizing: 'border-box', outline: 'none', background: '#fff' }}
                >
                  {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 500, color: '#8A8880', marginBottom: 5, display: 'block' }}>Lyrics</label>
              <textarea
                placeholder="Paste or type lyrics here"
                value={formData.lyrics}
                onChange={e => setFormData({ ...formData, lyrics: e.target.value })}
                rows={13}
                style={{ width: '100%', padding: 12, border: '1px solid #E5E3DB', borderRadius: 9, fontSize: 14, fontFamily: 'inherit', resize: 'vertical', lineHeight: 1.6, boxSizing: 'border-box', outline: 'none' }}
              />
            </div>
          </div>
        </>
      )}

      {showPinPrompt && (
        <div style={{
          position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10,
          borderRadius: 16
        }}>
          <div style={{
            background: '#fff', borderRadius: 14, padding: '1.5rem', width: '80%', maxWidth: 280,
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Lock size={16} color="#3C3489" />
              <p style={{ margin: 0, fontWeight: 500, fontSize: 15, color: '#222' }}>Admin PIN</p>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#9A988F' }}>Enter mo yung PIN para makapag-add o mag-edit.</p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={pinInput}
              onChange={e => { setPinInput(e.target.value.replace(/\D/g, '')); setPinError(''); }}
              onKeyDown={e => { if (e.key === 'Enter') submitPin(); }}
              placeholder="****"
              style={{
                width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E3DB', borderRadius: 9,
                fontSize: 18, letterSpacing: 6, textAlign: 'center', boxSizing: 'border-box', outline: 'none', marginBottom: 8
              }}
            />
            {pinError && <p style={{ color: '#A32D2D', fontSize: 12.5, margin: '0 0 8px' }}>{pinError}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setShowPinPrompt(false)} style={{
                flex: 1, height: 38, borderRadius: 9, border: '1px solid #E5E3DB', background: '#fff',
                cursor: 'pointer', fontSize: 13.5, color: '#666'
              }}>Cancel</button>
              <button onClick={submitPin} style={{
                flex: 1, height: 38, borderRadius: 9, border: 'none', background: '#3C3489', color: '#fff',
                cursor: 'pointer', fontSize: 13.5, fontWeight: 500
              }}>Unlock</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
