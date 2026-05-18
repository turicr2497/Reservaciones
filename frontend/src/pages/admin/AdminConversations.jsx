import { useState, useEffect, useRef } from 'react';
import api from '../../services/api';

export default function AdminConversations() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const bottomRef = useRef(null);

  const fetchConversations = async () => {
    try {
      const r = await api.get('/whatsapp/conversations');
      setConversations(r.data || []);
    } catch {
      console.error('Error cargando conversaciones');
    } finally {
      setLoadingList(false);
    }
  };

  const fetchMessages = async (userId) => {
    setLoadingChat(true);
    try {
      const r = await api.get(`/whatsapp/conversations/${userId}`);
      setMessages(r.data.messages || []);
    } catch {
      console.error('Error cargando mensajes');
    } finally {
      setLoadingChat(false);
    }
  };

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selected) fetchMessages(selected.user.id);
  }, [selected]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Hoy';
    if (d.toDateString() === yesterday.toDateString()) return 'Ayer';
    return d.toLocaleDateString('es-CR', { day: 'numeric', month: 'long' });
  };

  const groupByDate = (msgs) => {
    const groups = {};
    for (const msg of msgs) {
      const date = formatDate(msg.createdAt);
      if (!groups[date]) groups[date] = [];
      groups[date].push(msg);
    }
    return groups;
  };

  const truncate = (text, n = 50) => text?.length > n ? text.slice(0, n) + '...' : text;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, height: 'calc(100vh - 120px)', minHeight: 500 }}>
      <style>{`
        .conv-item:hover { background: var(--surface2) !important; cursor: pointer; }
        .conv-item.active { background: var(--surface2) !important; border-left: 3px solid var(--red) !important; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        .msg-bubble { animation: fadeIn 0.15s ease; }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontFamily: 'Barlow Condensed', fontWeight: 900, fontSize: 32, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text)', lineHeight: 1 }}>
          Conversaciones
        </h2>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>Historial de mensajes del bot de WhatsApp</p>
      </div>

      {/* Layout */}
      <div style={{ display: 'flex', gap: 16, flex: 1, overflow: 'hidden' }}>

        {/* Lista de conversaciones */}
        <div className="card" style={{ width: 280, flexShrink: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
          <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)' }}>
            <p style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)' }}>
              Clientes ({conversations.length})
            </p>
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            {loadingList ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>Cargando...</div>
            ) : conversations.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
                Aún no hay conversaciones
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.user.id}
                  className={`conv-item ${selected?.user.id === conv.user.id ? 'active' : ''}`}
                  onClick={() => setSelected(conv)}
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--border)',
                    borderLeft: selected?.user.id === conv.user.id ? '3px solid var(--red)' : '3px solid transparent',
                    transition: 'all 0.15s',
                  }}
                >
                  {/* Avatar */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: '50%',
                      background: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 15, fontWeight: 700, color: 'white', flexShrink: 0,
                    }}>
                      {conv.user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {conv.user.name}
                      </p>
                      <p style={{ fontSize: 11, color: 'var(--muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {conv.lastSender === 'bot' ? '🤖 ' : '👤 '}{truncate(conv.lastMessage, 35)}
                      </p>
                    </div>
                    <p style={{ fontSize: 10, color: 'var(--muted)', flexShrink: 0, marginLeft: 4 }}>
                      {formatTime(conv.lastAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Panel de chat */}
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
          {!selected ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: 'var(--muted)' }}>
              <span style={{ fontSize: 40 }}>💬</span>
              <p style={{ fontSize: 14 }}>Selecciona una conversación</p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16, fontWeight: 700, color: 'white',
                }}>
                  {selected.user.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{selected.user.name}</p>
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>{selected.user.phone || 'Sin teléfono'}</p>
                </div>
                <button
                  onClick={() => fetchMessages(selected.user.id)}
                  style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: 16 }}
                >
                  🔃
                </button>
              </div>

              {/* Mensajes */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {loadingChat ? (
                  <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, marginTop: 20 }}>Cargando mensajes...</div>
                ) : messages.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13, marginTop: 20 }}>Sin mensajes aún</div>
                ) : (
                  Object.entries(groupByDate(messages)).map(([date, msgs]) => (
                    <div key={date}>
                      {/* Separador de fecha */}
                      <div style={{ textAlign: 'center', margin: '12px 0 8px' }}>
                        <span style={{ fontSize: 11, color: 'var(--muted)', background: 'var(--surface2)', padding: '3px 10px', borderRadius: 10 }}>
                          {date}
                        </span>
                      </div>

                      {msgs.map((msg) => {
                        const isBot = msg.sender === 'bot';
                        return (
                          <div
                            key={msg.id}
                            className="msg-bubble"
                            style={{
                              display: 'flex',
                              justifyContent: isBot ? 'flex-start' : 'flex-end',
                              marginBottom: 4,
                            }}
                          >
                            <div style={{
                              maxWidth: '72%',
                              padding: '8px 12px',
                              borderRadius: isBot ? '4px 14px 14px 14px' : '14px 4px 14px 14px',
                              background: isBot ? 'var(--surface2)' : 'rgba(74,222,128,0.15)',
                              border: isBot ? '1px solid var(--border)' : '1px solid rgba(74,222,128,0.3)',
                            }}>
                              <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                {msg.text}
                              </p>
                              <p style={{ fontSize: 10, color: 'var(--muted)', marginTop: 4, textAlign: 'right' }}>
                                {isBot ? '🤖 ' : ''}{formatTime(msg.createdAt)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
