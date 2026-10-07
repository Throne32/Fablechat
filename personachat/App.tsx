'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, Variants, HTMLMotionProps } from 'framer-motion';
import { 
  MessageSquare, Plus, Trash2, Send, Bot, User, 
  Menu, Terminal, Copy, Check, Moon, Sun, X, Save, Users, Download
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { api, streamMessage, streamGroupChat, streamAutoChat } from './api';
import { Role, Session, SessionDetail, Message, GroupChat, GroupChatDetail, GroupChatMessage } from './types';
import { MOCK_ROLES } from './constants';
import { DebugDrawer } from './components/DebugDrawer';
import { SiteFooter, SiteHeader } from './components/StitchPages';
import { useAppLocation } from './navigation';

// Page-level transitions are intentionally omitted for immediate navigation.

const containerStagger: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const listItemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

// --- Utility Components ---

interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: 'primary' | 'ghost' | 'outline' | 'destructive';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'default', ...props }, ref) => {
    const variants = {
      primary: 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20',
      ghost: 'hover:bg-accent hover:text-accent-foreground',
      outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
      destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    };

    const sizes = {
      default: 'h-9 px-4 py-2',
      sm: 'h-8 rounded-md px-3 text-xs',
      lg: 'h-10 rounded-md px-8',
      icon: 'h-9 w-9',
    };

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: 0.95 }}
        whileHover={{ scale: 1.02 }}
        className={`inline-flex items-center justify-center rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 ${sizes[size]} ${variants[variant]} ${className}`}
        {...props}
      />
    );
  }
);

const TypingIndicator = () => (
  <div className="flex items-center space-x-1 px-4 py-3 bg-card border border-border rounded-2xl rounded-tl-sm w-fit shadow-sm">
    <motion.div
      className="w-2 h-2 bg-primary rounded-full"
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0 }}
    />
    <motion.div
      className="w-2 h-2 bg-primary/70 rounded-full"
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
    />
    <motion.div
      className="w-2 h-2 bg-primary/40 rounded-full"
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
    />
  </div>
);

// --- Page: Home (Role Selection) ---

const HomePage = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [, setLocation] = useAppLocation();

  useEffect(() => {
    setLoading(true);
    api.getRoles()
      .then(setRoles)
      .catch((err) => {
        console.error('Failed to load roles:', err);
        setError('Could not load characters. Preview data is shown instead.');
        setRoles(MOCK_ROLES);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSelectRole = async (roleId: string | number) => {
    try {
      const session = await api.createSession(roleId);
      setLocation(`/chat/${session.id}`);
    } catch (error: any) {
      console.error('Failed to create session:', error);
      const message = error?.message || 'Could not create the dialogue. Check that the backend service is running.';
      alert(message);
    }
  };

  const handleDeleteRole = async (roleId: string | number, roleName: string, e: React.MouseEvent) => {
    e.stopPropagation();

    const confirmed = window.confirm(`Delete “${roleName}”?\n\nCharacters with existing dialogues may not be removable.`);
    if (!confirmed) return;

    try {
      await api.deleteRole(roleId);
      alert(`“${roleName}” was deleted.`);
      
      const updatedRoles = await api.getRoles();
      setRoles(updatedRoles);
    } catch (error: any) {
      console.error('Failed to delete character:', error);
      alert(`Delete failed: ${error.message || 'Unknown error'}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/50 to-background flex flex-col items-center justify-center p-4 sm:p-8"
    >
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[100px] opacity-20 animate-pulse-slow" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[100px] opacity-20 animate-pulse-slow" style={{ animationDelay: '1.5s' }} />
      </div>

      <div className="max-w-4xl w-full space-y-12 relative z-10">
        <div className="text-center space-y-4">
          <motion.h1 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="text-4xl sm:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary via-amber-400 to-orange-500 drop-shadow-sm"
          >
            FableChat
          </motion.h1>
          <motion.p 
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-muted-foreground text-lg sm:text-xl max-w-2xl mx-auto"
          >
            Give your story characters a voice. Chat with them, explore their minds, and shape their stories.
          </motion.p>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2 text-yellow-500 text-sm max-w-md mx-auto"
            >
              {error}
            </motion.div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        ) : (
        <>
          <div className="flex justify-center mb-6">
            <Button
              onClick={() => setShowRoleForm(true)}
              variant="outline"
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              + Create Character
            </Button>
          </div>

          <motion.div 
            variants={containerStagger}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {roles.map((role) => (
            <motion.div
              key={role.id}
              variants={listItemVariants}
              whileHover={{ 
                y: -12, 
                transition: { type: "spring", stiffness: 400, damping: 25 }
              }}
              onClick={() => handleSelectRole(role.id)}
              className="group cursor-pointer relative bg-card border border-border rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl hover:shadow-primary/10 transition-shadow duration-300"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${role.themeColor || 'from-primary/10 to-transparent'} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
              
              {/* Character actions */}
              <button
                onClick={(e) => handleDeleteRole(role.id, role.name, e)}
                className="absolute top-3 right-3 z-10 p-2 rounded-full bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white opacity-0 group-hover:opacity-100 transition-all duration-200"
                title="Delete character"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              
              <div className="p-6 flex flex-col items-center text-center space-y-4">
                <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-background shadow-xl ring-2 ring-primary/20 group-hover:ring-primary/60 transition-all duration-300 group-hover:scale-105">
                  <img src={role.avatar} alt={role.name} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-xl font-bold tracking-tight">{role.name}</h3>
                  <p className="text-xs text-primary font-bold uppercase tracking-wider mt-1">{role.tagline}</p>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                  {role.intro}
                </p>
                <Button className="w-full mt-4 group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                  Chat Now
                </Button>
              </div>
            </motion.div>
          ))}
        </motion.div>
        </>
        )}
      </div>

      {/* Character creation */}
      <RoleFormModal
        isOpen={showRoleForm}
        onClose={() => {
          setShowRoleForm(false);
          api.getRoles().then(setRoles).catch(console.error);
        }}
      />
    </div>
  );
};

// --- Character creation form ---
const RoleFormModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    avatar_url: '',
    intro: '',
    worldview: '',
    style: '',
    boundaries: ''
  });
  const [saving, setSaving] = useState(false);
  const [selectedEmoji, setSelectedEmoji] = useState('🤖');

  const emojis = ['🤖', '👤', '🎭', '🎨', '💡', '🚀', '⚡', '🌟', '💬', '🎯', '🔮', '🎪', '🦄', '🐉', '🦊', '🐺'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.intro) {
      alert('Enter at least a character name and introduction.');
      return;
    }

    setSaving(true);
    try {
      // Generate a lightweight fallback avatar from the selected emoji.
      const avatarUrl = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%236366F1' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-size='80' fill='white'%3E${selectedEmoji}%3C/text%3E%3C/svg%3E`;
      
      await api.createRole({
        ...formData,
        avatar_url: formData.avatar_url || avatarUrl,
        worldview: formData.worldview || 'Not defined yet',
        style: formData.style || 'Natural dialogue',
        boundaries: formData.boundaries || 'Follow the character profile and author direction'
      });
      
      alert('Character created.');
      onClose();
      
      setFormData({
        name: '',
        avatar_url: '',
        intro: '',
        worldview: '',
        style: '',
        boundaries: ''
      });
    } catch (error: any) {
      console.error('Failed to create character:', error);
      alert(`Creation failed: ${error.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-background border border-border rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b border-border flex items-center justify-between">
            <h2 className="text-2xl font-bold">Create a Character</h2>
            <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Avatar selection */}
            <div>
              <label className="block text-sm font-medium mb-2">Avatar Icon</label>
              <div className="grid grid-cols-8 gap-2">
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`aspect-square text-3xl rounded-lg border-2 transition-all hover:scale-110 ${
                      selectedEmoji === emoji 
                        ? 'border-primary bg-primary/10 scale-110' 
                        : 'border-border bg-muted/50 hover:border-primary/50'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Character Name */}
            <div>
              <label className="block text-sm font-medium mb-2">Character Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Aria the Wanderer, Lord Varek, Elara the Sage..."
                className="w-full px-4 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            {/* Character Bio */}
            <div>
              <label className="block text-sm font-medium mb-2">Character Bio *</label>
              <textarea
                value={formData.intro}
                onChange={(e) => setFormData({ ...formData, intro: e.target.value })}
                placeholder="Describe who this character is, their role in your story..."
                className="w-full px-4 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[80px]"
                required
              />
            </div>

            {/* World & Backstory */}
            <div>
              <label className="block text-sm font-medium mb-2">World & Backstory (optional)</label>
              <textarea
                value={formData.worldview}
                onChange={(e) => setFormData({ ...formData, worldview: e.target.value })}
                placeholder="Where does this character come from? What world do they inhabit?..."
                className="w-full px-4 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[80px]"
              />
            </div>

            {/* Speaking Style */}
            <div>
              <label className="block text-sm font-medium mb-2">Speaking Style (optional)</label>
              <textarea
                value={formData.style}
                onChange={(e) => setFormData({ ...formData, style: e.target.value })}
                placeholder="How does this character speak? Formal, poetic, blunt, mysterious?..."
                className="w-full px-4 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[80px]"
              />
            </div>

            {/* Limits & Boundaries */}
            <div>
              <label className="block text-sm font-medium mb-2">Limits & Boundaries (optional)</label>
              <textarea
                value={formData.boundaries}
                onChange={(e) => setFormData({ ...formData, boundaries: e.target.value })}
                placeholder="What won't this character do or say?..."
                className="w-full px-4 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[60px]"
              />
            </div>
          </form>

          {/* Footer Buttons */}
          <div className="p-6 border-t border-border flex gap-3 justify-end">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              onClick={handleSubmit}
              disabled={saving || !formData.name || !formData.intro}
              className="gap-2"
            >
              {saving ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Create Character
                </>
              )}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// --- Component: Chat Bubble ---

const ChatBubble: React.FC<{ message: Message }> = ({ message }) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isSystem) {
    return (
      <div className="flex justify-center py-4">
        <span className="text-xs text-muted-foreground bg-muted/50 px-3 py-1 rounded-full border border-border/50 backdrop-blur-sm">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div className={`flex max-w-[85%] sm:max-w-[75%] gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center overflow-hidden border border-border shadow-sm">
          {isUser ? <User className="w-5 h-5 text-muted-foreground" /> : <Bot className="w-5 h-5 text-primary" />}
        </div>

        {/* Content */}
        <div className={`group relative px-4 py-3 rounded-2xl shadow-sm text-sm sm:text-base leading-relaxed overflow-hidden transition-all ${
          isUser 
            ? 'bg-primary text-primary-foreground rounded-tr-sm shadow-primary/20' 
            : 'bg-card text-card-foreground border border-border rounded-tl-sm shadow-md'
        }`}>
          {isUser ? (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          ) : (
             // Added specific prose overrides to force text color in dark mode
             <div className="prose prose-sm dark:prose-invert max-w-none break-words text-foreground prose-p:text-foreground prose-headings:text-foreground prose-strong:text-foreground prose-code:text-foreground prose-ul:text-foreground prose-ol:text-foreground">
                <ReactMarkdown>{message.content}</ReactMarkdown>
             </div>
          )}
          
          {/* Actions (Copy) */}
          {!isUser && (
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={handleCopy}
                className="p-1 bg-background/80 backdrop-blur rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

// --- Page: Chat Interface ---

export const ChatPage = ({ params }: { params: { id: string } }) => {
  const sessionId = params.id;
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSession, setCurrentSession] = useState<SessionDetail | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const cancelStreamRef = useRef<(() => void) | null>(null);
  const [, setLocation] = useAppLocation();

  // Load the account's dialogue list.
  useEffect(() => {
    api.getSessions()
      .then((sessions) => {
        setSessions(sessions);
      })
      .catch((error) => {
        console.error('Failed to load dialogue list:', error);
      });
  }, [sessionId]);

  // Load the selected dialogue.
  useEffect(() => {
    setSidebarOpen(false);
    api.getSessionDetail(sessionId)
      .then((session) => {
        setCurrentSession(session);
      })
      .catch((error) => {
        console.error('Failed to load dialogue:', error);
        // Keep the previous dialogue visible if the request fails.
      });
    return () => {
      if (cancelStreamRef.current) cancelStreamRef.current();
    };
  }, [sessionId]);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom('auto');
  }, [currentSession?.messages, isStreaming]);

  const handleScroll = () => {
    if (!scrollAreaRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
    const atBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShowScrollBottom(!atBottom);
  };

  const handleSend = async () => {
    if (!input.trim() || isStreaming || !currentSession) return;

    const userMsg: Message = {
      id: `temp_${Date.now()}`,
      role: 'user',
      content: input,
      createdAt: new Date().toISOString()
    };

    const updatedMessages = [...currentSession.messages, userMsg];
    // Add temporary assistant placeholder (will be replaced by real message or stream)
    const assistantMsgId = `assistant_${Date.now()}`;
    const assistantPlaceholder: Message = {
      id: assistantMsgId,
      role: 'assistant',
      content: '', // Start empty
      createdAt: new Date().toISOString()
    };

    setCurrentSession({
      ...currentSession,
      messages: [...updatedMessages, assistantPlaceholder]
    });
    setInput('');
    setChatError(null);
    setIsStreaming(true);

    cancelStreamRef.current = await streamMessage(
      sessionId,
      userMsg.content,
      (textChunk) => {
        setCurrentSession(prev => {
          if (!prev) return null;
          const msgs = [...prev.messages];
          const lastMsg = msgs[msgs.length - 1];
          if (lastMsg.id === assistantMsgId) {
            msgs[msgs.length - 1] = { ...lastMsg, content: lastMsg.content + textChunk };
          }
          return { ...prev, messages: msgs };
        });
        scrollToBottom();
      },
      (finalMsgId) => {
        setIsStreaming(false);
        cancelStreamRef.current = null;
      },
      (error) => {
        setIsStreaming(false);
        setChatError(error);
        setCurrentSession(prev => prev ? {
          ...prev,
          messages: prev.messages.filter((message) => message.id !== assistantMsgId),
        } : null);
        cancelStreamRef.current = null;
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewSession = async () => {
    if (isCreatingSession) return;
    
    if (!currentSession) {
      alert('The current dialogue has not loaded yet.');
      return;
    }
    
    const roleId = currentSession.roleId || currentSession.role_id;
    
    if (!roleId) {
      alert('Character information is unavailable. Return to Characters and try again.');
      return;
    }
    
    setIsCreatingSession(true);
    try {
      const newSess = await api.createSession(roleId);
      
      // Refresh before navigating so the new dialogue appears immediately.
      const updatedSessions = await api.getSessions();
      setSessions(updatedSessions);
      
      setLocation(`/chat/${newSess.id}`);
    } catch (error: any) {
      console.error('Failed to create dialogue:', error);
      alert(`Could not create a new dialogue: ${error.message || 'Unknown error'}`);
    } finally {
      setIsCreatingSession(false);
    }
  };

  const handleClearSession = async () => {
    if (confirm('Clear the current dialogue? This cannot be undone.')) {
      await api.clearSession(sessionId);
      setCurrentSession(prev => prev ? { ...prev, messages: [] } : null);
    }
  };

  const handleExportChat = () => {
    if (!currentSession || currentSession.messages.length === 0) {
      alert('There is no dialogue to export.');
      return;
    }
    let content = `# Dialogue: ${currentSession.title || 'Character conversation'}\n\n`;
    content += `*Exported: ${new Date().toLocaleString()}*\n\n---\n\n`;

    currentSession.messages.forEach(msg => {
      const name = msg.role === 'user' ? 'Author' : (currentSession.role_name || 'Character');
      content += `**${name}**:\n${msg.content}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat_export_${sessionId}_${new Date().getTime()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeleteSession = async (sessionIdToDelete: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!confirm(`Delete dialogue ${sessionIdToDelete}? This cannot be undone.`)) {
      return;
    }
    
    try {
      await api.deleteSession(sessionIdToDelete);
      
      const updatedSessions = await api.getSessions();
      setSessions(updatedSessions);
      
      // Leave a deleted dialogue for the newest remaining one, or home.
      if (String(sessionIdToDelete) === String(sessionId)) {
        if (updatedSessions.length > 0) {
          setLocation(`/chat/${updatedSessions[0].id}`);
        } else {
          setLocation('/');
        }
      }
    } catch (error: any) {
      console.error('Failed to delete dialogue:', error);
      alert(`Delete failed: ${error.message || 'Unknown error'}`);
    }
  };

  return (
    <div className="chat-studio flex h-screen bg-background overflow-hidden relative"
    >
      <DebugDrawer isOpen={debugOpen} onClose={() => setDebugOpen(false)} sessionId={sessionId} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm z-30"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <motion.aside 
        className={`chronicle-rail fixed z-40 w-72 h-full bg-card border-r border-border flex flex-col transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ backgroundColor: 'hsl(var(--card))' }}
      >
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <Button variant="ghost" onClick={() => setLocation('/characters')} className="px-2">
              Characters
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              onClick={handleNewSession} 
              disabled={isCreatingSession || !currentSession}
              className="h-8 w-8"
              title={!currentSession ? 'Waiting for the dialogue to load…' : 'New dialogue'}
            >
              {isCreatingSession ? (
                <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
            </Button>
          </div>
          <Button 
            variant="outline" 
            onClick={() => setLocation('/group-chats')} 
            className="w-full gap-2"
          >
            <Users className="w-4 h-4" />
            Ensemble chats
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {sessions.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              <p>No conversations yet</p>
              <p className="text-xs mt-2">Use the plus button above to create one.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {sessions.map((sess) => {
                const isActive = String(sess.id) === String(sessionId);
                return (
                  <div key={sess.id} className="group relative">
                    <button
                      onClick={() => setLocation(`/chat/${sess.id}`)}
                      className={`w-full text-left px-4 py-3 pr-12 text-sm transition-all duration-200 border-l-2 ${
                        isActive
                        ? 'bg-accent text-accent-foreground border-primary' 
                        : 'text-foreground border-transparent hover:bg-accent/50 hover:border-primary/30'
                      }`}
                    >
                      <div className="font-medium truncate text-foreground">
                        {sess.title || `Dialogue ${sess.id}`}
                      </div>
                      <div className="text-xs opacity-60 mt-1">
                        {sess.updated_at || sess.updatedAt ?
                          new Date((sess.updated_at || sess.updatedAt)!).toLocaleDateString('en-US') :
                          'Just now'}
                      </div>
                    </button>
                    <button
                      onClick={(e) => handleDeleteSession(sess.id, e)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 opacity-0 group-hover:opacity-100 hover:bg-destructive/10 rounded-md transition-all"
                      title="Delete dialogue"
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border bg-card/30">
          <ThemeToggle />
        </div>
      </motion.aside>

      <main className="dialogue-stage flex-1 flex flex-col h-full relative bg-background">
        <header className="studio-header h-16 px-4 md:px-6 border-b border-border flex items-center justify-between bg-background/80 backdrop-blur sticky top-0 z-10">
          <div className="flex items-center gap-3">
             <button onClick={() => setSidebarOpen(true)} className="p-2 -ml-2 rounded-md hover:bg-muted" aria-label="Open dialogue history">
               <Menu className="w-5 h-5" />
             </button>
             {currentSession && (
               <motion.div 
                  initial={{ opacity: 0, x: -10 }} 
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3"
                >
                 <div className="relative group">
                   <div className="w-10 h-10 rounded-full overflow-hidden border border-border shadow-sm">
                      <img 
                        src={currentSession.role?.avatar || currentSession.role?.avatar_url || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect fill='%23131b2e' width='100' height='100'/%3E%3Ctext x='50%25' y='55%25' text-anchor='middle' font-family='serif' font-size='52' fill='%23f59e0b'%3EF%3C/text%3E%3C/svg%3E"}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                   </div>
                   <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background transition-colors duration-500 ${isStreaming ? 'bg-amber-500' : 'bg-green-500'}`} />
                 </div>
                 <div className="hidden sm:block">
                    <h2 className="font-semibold text-sm">{currentSession.role?.name || 'Current dialogue'}</h2>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      {isStreaming ? (
                        <span className="flex items-center gap-1 text-amber-500">
                          <span className="animate-pulse">●</span> Thinking...
                        </span>
                      ) : (
                        <span className="text-green-600">● Online</span>
                      )}
                    </p>
                 </div>
               </motion.div>
             )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={handleExportChat} title="Export dialogue" size="icon">
              <Download className="w-4 h-4 text-muted-foreground hover:text-primary" />
            </Button>
            <Button variant="ghost" onClick={handleClearSession} title="Clear dialogue" size="icon">
              <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
            </Button>
            <Button variant="ghost" onClick={() => setDebugOpen(true)} title="Diagnostics" size="icon">
              <Terminal className="w-4 h-4 text-muted-foreground" />
            </Button>
          </div>
        </header>

        <div 
          ref={scrollAreaRef}
          onScroll={handleScroll}
          className="dialogue-scroll flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth"
        >
          <div className="max-w-3xl mx-auto min-h-full">
            {!currentSession ? (
               <div className="h-full flex items-center justify-center">
                 <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
               </div>
            ) : currentSession.messages.length === 0 ? (
               <div className="story-sparks h-full flex flex-col items-center justify-center text-muted-foreground space-y-4">
                 <MessageSquare className="w-10 h-10" />
                 <span className="eyebrow">Dialogue prompts</span>
                 <h3>Open the scene</h3>
                 <p>Choose a direction or write your own first line.</p>
                 <div className="story-spark-list">
                   {['Tell me what you are hiding.', 'Describe where we are right now.', 'What do you want from me?'].map((prompt) => (
                     <button key={prompt} onClick={() => setInput(prompt)}>{prompt}</button>
                   ))}
                 </div>
               </div>
            ) : (
               <>
                 {currentSession.messages.map(msg => (
                   // If message is empty (waiting for first chunk), show typing indicator instead of empty bubble
                   msg.role === 'assistant' && msg.content === '' && isStreaming ? (
                     <div key={msg.id} className="mb-6 flex justify-start w-full">
                       <div className="flex max-w-[75%] gap-3">
                         <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center overflow-hidden border border-border">
                            <Bot className="w-5 h-5 text-primary" />
                         </div>
                         <TypingIndicator />
                       </div>
                     </div>
                   ) : (
                     <ChatBubble key={msg.id} message={msg} />
                   )
                 ))}
               </>
            )}
            <div ref={messagesEndRef} className="h-4" />
          </div>
        </div>
        
        <AnimatePresence>
          {showScrollBottom && (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              onClick={() => scrollToBottom()}
              className="absolute bottom-24 right-8 px-3 py-2 bg-primary text-primary-foreground rounded-full text-xs font-semibold shadow-lg z-20 hover:bg-primary/90 hover:scale-105 transition-transform"
            >
              Latest
            </motion.button>
          )}
        </AnimatePresence>

        <div className="studio-composer p-4 md:p-6 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t border-border">
          <div className="max-w-3xl mx-auto relative group">
            {chatError && (
              <div role="alert" className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {chatError}
              </div>
            )}
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Speak in character, test a line, or direct the scene…"
              disabled={isStreaming}
              className="w-full min-h-[56px] max-h-[200px] p-4 pr-14 rounded-2xl border border-input bg-card shadow-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring/50 disabled:opacity-60 transition-all duration-300"
              style={{ height: 'auto' }}
            />
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
              className="absolute right-3 bottom-3 p-2 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:bg-muted disabled:text-muted-foreground shadow-md transition-all"
            >
              <Send className="w-4 h-4" />
            </motion.button>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-3 opacity-60">
            Responses follow the character folio. Review important story facts before publishing.
          </p>
        </div>
      </main>
    </div>
  );
};
// --- Theme Toggle ---
const ThemeToggle = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const initialTheme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark';
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(initialTheme);
    setTheme(initialTheme);
  }, []);

  const handleThemeChange = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  return (
    <div className="flex items-center justify-between p-2 bg-background border border-border rounded-lg shadow-sm">
      <span className="text-sm font-medium pl-2">Appearance</span>
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={handleThemeChange}
        className="p-2 rounded-md hover:bg-muted transition-colors"
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        <AnimatePresence mode='wait'>
          {theme === 'dark' ? (
             <motion.div key="moon" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                <Moon className="w-4 h-4 text-amber-500" />
             </motion.div>
          ) : (
             <motion.div key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                <Sun className="w-4 h-4 text-amber-500" />
             </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
};
// --- App Router Entry ---

export const GroupChatsPage = () => {
  const [groupChats, setGroupChats] = useState<GroupChat[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [, setLocation] = useAppLocation();

  useEffect(() => {
    loadGroupChats();
  }, []);

  const loadGroupChats = () => {
    Promise.all([
      api.getGroupChats(),
      api.getSessions()
    ]).then(([chats, sess]) => {
      setGroupChats(chats);
      setSessions(sess);
    }).catch(console.error).finally(() => setLoadingGroups(false));
  };

  const handleDeleteGroupChat = async (groupChatId: number, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!confirm(`Delete ensemble “${title}”? This cannot be undone.`)) {
      return;
    }

    try {
      await api.deleteGroupChat(groupChatId);
      alert(`Ensemble “${title}” was deleted.`);
      loadGroupChats();
    } catch (error: any) {
      alert(`Delete failed: ${error.message || 'Unknown error'}`);
    }
  };

  return (
    <div className="nocturne-page min-h-screen bg-background">
      <SiteHeader active="ensemble" />
      <main className="ensemble-library p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="eyebrow">Collaborative scenes</span>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Users className="w-8 h-8" />
              Ensemble dialogues
            </h1>
            <p className="text-muted-foreground mt-2">Put several characters in one scene and watch their voices collide.</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => window.history.back()} variant="outline">
              Back
            </Button>
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create ensemble
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groupChats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => setLocation(`/group-chat/${chat.id}`)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setLocation(`/group-chat/${chat.id}`);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Open ensemble ${chat.title}`}
              className="ensemble-card group relative p-6 bg-card border border-border rounded-xl hover:shadow-lg transition-all cursor-pointer"
            >
              <button
                onClick={(e) => handleDeleteGroupChat(chat.id, chat.title, e)}
                className="absolute top-3 right-3 p-2 opacity-60 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-red-500/10 rounded-md transition-all"
                title="Delete ensemble"
                aria-label={`Delete ensemble ${chat.title}`}
              >
                <Trash2 className="w-4 h-4 text-muted-foreground hover:text-red-500" />
              </button>
              <h3 className="font-bold text-lg mb-2 pr-8">{chat.title}</h3>
              {chat.description && (
                <p className="text-sm text-muted-foreground mb-3">{chat.description}</p>
              )}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="w-3 h-3" />
                <span>{new Date(chat.created_at).toLocaleDateString('en')}</span>
              </div>
            </div>
          ))}
        </div>

        {!loadingGroups && groupChats.length === 0 && (
          <section className="ensemble-empty" aria-labelledby="empty-ensemble-title">
            <span className="ensemble-empty__mark"><Users className="w-7 h-7" /></span>
            <span className="eyebrow">The stage is waiting</span>
            <h2 id="empty-ensemble-title">Bring two voices into one scene.</h2>
            <p>Create individual dialogues first, then gather those characters around the same table, secret, or conflict.</p>
            <div className="ensemble-empty__actions">
              <Button onClick={() => setLocation('/characters') } variant="outline">View characters</Button>
              <Button onClick={() => setShowCreateForm(true)}><Plus className="w-4 h-4 mr-2" />Create ensemble</Button>
            </div>
          </section>
        )}

        {showCreateForm && (
          <GroupChatCreateModal
            sessions={sessions}
            onClose={() => {
              setShowCreateForm(false);
              api.getGroupChats().then(setGroupChats);
            }}
          />
        )}
      </div>
      </main>
      <SiteFooter />
    </div>
  );
};

// --- Ensemble creation form ---
const GroupChatCreateModal: React.FC<{ sessions: Session[]; onClose: () => void }> = ({ sessions, onClose }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSessions, setSelectedSessions] = useState<number[]>([]);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || selectedSessions.length < 2) {
      alert('Enter a title and choose at least two characters.');
      return;
    }

    setCreating(true);
    try {
      await api.createGroupChat({
        title,
        description,
        session_ids: selectedSessions
      });
      alert('Ensemble created.');
      onClose();
    } catch (error: any) {
      alert(`Creation failed: ${error.message || 'Unknown error'}`);
    } finally {
      setCreating(false);
    }
  };

  const toggleSession = (sessionId: number) => {
    setSelectedSessions(prev =>
      prev.includes(sessionId)
        ? prev.filter(id => id !== sessionId)
        : [...prev, sessionId]
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-background border border-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        <div className="p-6 border-b border-border flex items-center justify-between">
          <h2 className="text-2xl font-bold">Create an ensemble</h2>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Scene title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="The council before dawn…"
              className="w-full px-4 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Scene direction (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the conflict, place, or question bringing them together…"
              className="w-full px-4 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary min-h-[80px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-3">
              Choose characters * ({selectedSessions.length} selected; minimum 2)
            </label>
            <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto">
              {sessions.map((session) => (
                <button
                  type="button"
                  key={session.id}
                  onClick={() => toggleSession(Number(session.id))}
                  aria-pressed={selectedSessions.includes(Number(session.id))}
                  className={`p-4 rounded-lg border-2 cursor-pointer text-left transition-all ${
                    selectedSessions.includes(Number(session.id))
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={session.role?.avatar_url || session.role?.avatar}
                      alt={session.role?.name}
                      className="w-10 h-10 rounded-full"
                    />
                    <div className="flex-1">
                      <div className="font-medium">{session.role?.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {session.title || 'New dialogue'}
                      </div>
                    </div>
                    {selectedSessions.includes(Number(session.id)) && (
                      <Check className="w-5 h-5 text-primary" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </form>

        <div className="p-6 border-t border-border flex gap-3 justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={creating || !title || selectedSessions.length < 2}
            className="gap-2"
          >
            {creating ? 'Creating…' : 'Create ensemble'}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// --- Ensemble dialogue page ---
export const GroupChatPage: React.FC<{ params: { id: string } }> = ({ params }) => {
  const [groupChat, setGroupChat] = useState<GroupChatDetail | null>(null);
  const [messages, setMessages] = useState<GroupChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isAutoChat, setIsAutoChat] = useState(false);
  const [currentSpeaker, setCurrentSpeaker] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState<{ [roleId: number]: string }>({});
  const [showMemberMenu, setShowMemberMenu] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [availableSessions, setAvailableSessions] = useState<Session[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const streamCloseRef = useRef<(() => void) | null>(null);
  const [, setLocation] = useAppLocation();

  const loadGroupChatData = () => {
    api.getGroupChatDetail(params.id)
      .then((data: GroupChatDetail) => {
        setGroupChat(data);
        setMessages(data.messages);
      })
      .catch(console.error);
  };

  useEffect(() => {
    loadGroupChatData();
    // Load available dialogues for the cast picker.
    api.getSessions().then(setAvailableSessions).catch(console.error);
  }, [params.id]);

  const handleRemoveMember = async (sessionId: number, roleName: string) => {
    if (!confirm(`Remove ${roleName} from this ensemble?`)) return;

    try {
      await api.removeGroupChatMember(params.id, sessionId);
      loadGroupChatData();
    } catch (error: any) {
      alert(`Could not remove the character: ${error.message || 'Unknown error'}`);
    }
  };

  const handleAddMember = async (sessionId: number) => {
    try {
      await api.addGroupChatMember(params.id, sessionId);
      setShowAddMemberModal(false);
      loadGroupChatData();
    } catch (error: any) {
      alert(`Could not add the character: ${error.message || 'Unknown error'}`);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const handleSend = async () => {
    if (!inputMessage.trim() || isStreaming) return;

    const userMsg = inputMessage;
    setInputMessage('');
    setIsStreaming(true);
    setStreamingContent({});

    try {
      const closeStream = await streamGroupChat(
        params.id,
        userMsg,
        (event) => {
          if (event.type === 'user_message') {
            setMessages(prev => [...prev, {
              id: Date.now(),
              group_chat_id: Number(params.id),
              sender: 'user',
              content: event.content || '',
              created_at: new Date().toISOString()
            }]);
          } else if (event.type === 'agent_start') {
            setCurrentSpeaker(event.role_name || '');
            setStreamingContent(prev => ({ ...prev, [event.role_id!]: '' }));
          } else if (event.type === 'agent_chunk') {
            setStreamingContent(prev => ({
              ...prev,
              [event.role_id!]: (prev[event.role_id!] || '') + event.chunk
            }));
          } else if (event.type === 'agent_complete') {
            setMessages(prev => [...prev, {
              id: Date.now() + Math.random(),
              group_chat_id: Number(params.id),
              session_id: undefined,
              role_id: event.role_id,
              role_name: event.role_name,
              sender: 'assistant',
              content: event.content!,
              created_at: new Date().toISOString()
            }]);
            setStreamingContent(prev => {
              const next = { ...prev };
              delete next[event.role_id!];
              return next;
            });
            setCurrentSpeaker(null);
          } else if (event.type === 'all_complete') {
            setIsStreaming(false);
            setCurrentSpeaker(null);
            setStreamingContent({});
          }
        },
        (error) => {
          alert(`Dialogue failed: ${error}`);
          setIsStreaming(false);
        }
      );

      streamCloseRef.current = closeStream;
    } catch (error: any) {
      alert(`Send failed: ${error.message}`);
      setIsStreaming(false);
    }
  };

  const handleInterrupt = () => {
    if (streamCloseRef.current) {
      streamCloseRef.current();
      streamCloseRef.current = null;
    }
    setIsStreaming(false);
    setIsAutoChat(false);
    setCurrentSpeaker(null);
    setStreamingContent({});
  };

  const handleStartAutoChat = async () => {
    if (!inputMessage.trim() || isStreaming) return;

    const topic = inputMessage;
    setInputMessage('');
    setIsStreaming(true);
    setIsAutoChat(true);
    setStreamingContent({});

    try {
      const closeStream = await streamAutoChat(
        params.id,
        topic,
        20,
        (event) => {
          if (event.type === 'user_message') {
            setMessages(prev => [...prev, {
              id: Date.now(),
              group_chat_id: Number(params.id),
              sender: 'user',
              content: event.content || '',
              created_at: new Date().toISOString()
            }]);
          } else if (event.type === 'agent_start') {
            setCurrentSpeaker(event.role_name || '');
            setStreamingContent(prev => ({ ...prev, [event.role_id!]: '' }));
          } else if (event.type === 'agent_chunk') {
            setStreamingContent(prev => ({
              ...prev,
              [event.role_id!]: (prev[event.role_id!] || '') + event.chunk
            }));
          } else if (event.type === 'agent_complete') {
            setMessages(prev => [...prev, {
              id: Date.now() + Math.random(),
              group_chat_id: Number(params.id),
              session_id: undefined,
              role_id: event.role_id,
              role_name: event.role_name,
              sender: 'assistant',
              content: event.content!,
              created_at: new Date().toISOString()
            }]);
            setStreamingContent(prev => {
              const next = { ...prev };
              delete next[event.role_id!];
              return next;
            });
            setCurrentSpeaker(null);
          } else if (event.type === 'all_complete') {
            setIsStreaming(false);
            setIsAutoChat(false);
            setCurrentSpeaker(null);
            setStreamingContent({});
          }
        },
        (error) => {
          alert(`Auto dialogue failed: ${error}`);
          setIsStreaming(false);
          setIsAutoChat(false);
        }
      );

      streamCloseRef.current = closeStream;
    } catch (error: any) {
      alert(`Could not start: ${error.message}`);
      setIsStreaming(false);
      setIsAutoChat(false);
    }
  };

  if (!groupChat) {
    return <div className="nocturne-page flex items-center justify-center h-screen">Loading ensemble…</div>;
  }

  return (
    <div className="chat-studio ensemble-studio h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="studio-header border-b border-border p-4 flex items-center justify-between bg-card">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => window.history.back()}>
            Back
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5" />
              {groupChat.title}
            </h1>
            {groupChat.description && (
              <p className="text-sm text-muted-foreground">{groupChat.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMemberMenu(!showMemberMenu)}
              className="gap-2"
            >
              <Users className="w-4 h-4" />
              Cast ({groupChat.sessions.length})
            </Button>
            {showMemberMenu && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-card border border-border rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
                <div className="p-2">
                  <div className="flex items-center justify-between p-2 border-b border-border mb-2">
                    <span className="font-medium text-sm">Ensemble cast</span>
                    <Button
                      size="sm"
                      onClick={() => {
                        setShowAddMemberModal(true);
                        setShowMemberMenu(false);
                      }}
                      className="h-7"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Add
                    </Button>
                  </div>
                  {groupChat.sessions.map((s) => (
                    <div key={s.session_id} className="flex items-center justify-between p-2 hover:bg-muted rounded-md group">
                      <div className="flex items-center gap-2">
                        <img src={s.role_avatar} alt={s.role_name} className="w-8 h-8 rounded-full" />
                        <span className="text-sm">{s.role_name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveMember(s.session_id, s.role_name)}
                        className="opacity-0 group-hover:opacity-100 h-7 text-red-500 hover:text-red-600"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="dialogue-scroll flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, idx) => {
          // Cast changes and other system messages.
          if (msg.sender === 'system') {
            return (
              <div key={idx} className="flex justify-center">
                <div className="px-4 py-2 bg-muted/50 rounded-full text-xs text-muted-foreground">
                  {msg.content}
                </div>
              </div>
            );
          }

          // Author and character messages.
          return (
            <div
              key={idx}
              className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'assistant' && msg.role_avatar && (
                <img src={msg.role_avatar} alt={msg.role_name} className="w-10 h-10 rounded-full" />
              )}
              <div className={`max-w-[70%] ${msg.sender === 'user' ? 'order-first' : ''}`}>
                {msg.sender === 'assistant' && (
                  <div className="text-sm font-medium text-primary mb-1">{msg.role_name}</div>
                )}
                <div className={`p-4 rounded-2xl ${
                  msg.sender === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted'
                }`}>
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                </div>
              </div>
              {msg.sender === 'user' && (
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                  <User className="w-5 h-5 text-primary-foreground" />
                </div>
              )}
            </div>
          );
        })}

        {/* In-progress streamed messages */}
        {Object.entries(streamingContent).map(([roleId, content]) => {
          const session = groupChat.sessions.find(s => s.role_id === Number(roleId));
          return (
            <div key={roleId} className="flex gap-3">
              <img src={session?.role_avatar} alt={session?.role_name} className="w-10 h-10 rounded-full" />
              <div className="max-w-[70%]">
                <div className="text-sm font-medium text-primary mb-1">{session?.role_name}</div>
                <div className="p-4 rounded-2xl bg-muted">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{String(content)}</ReactMarkdown>
                    <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-1" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {currentSpeaker && Object.keys(streamingContent).length === 0 && (
          <div className="text-center text-sm text-muted-foreground">
            {currentSpeaker} is thinking…
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Composer */}
      <div className="studio-composer border-t border-border p-4 bg-card">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !isStreaming && (e.shiftKey ? handleStartAutoChat() : handleSend())}
            placeholder={isStreaming ? (isAutoChat ? 'The characters are continuing the scene…' : 'The characters are responding…') : 'Set the scene; Enter sends, Shift+Enter starts an autonomous exchange'}
            disabled={isStreaming}
            className="min-w-0 w-full flex-1 px-4 py-3 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {isStreaming ? (
            <Button onClick={handleInterrupt} variant="outline" className="w-full gap-2 sm:w-auto">
              <X className="w-4 h-4" />
              Interrupt
            </Button>
          ) : (
            <>
              <Button onClick={handleSend} disabled={!inputMessage.trim()} className="w-full gap-2 sm:w-auto">
                <Send className="w-4 h-4" />
                Send
              </Button>
              <Button 
                onClick={handleStartAutoChat} 
                disabled={!inputMessage.trim()} 
                variant="outline"
                className="w-full gap-2 sm:w-auto"
                title="Let the characters continue this discussion automatically"
              >
                <Bot className="w-4 h-4" />
                Auto dialogue
              </Button>
            </>
          )}
        </div>
        {isAutoChat && isStreaming && (
          <div className="mt-2 text-xs text-muted-foreground text-center">
            The characters are continuing the scene. Use Interrupt to stop them at any time.
          </div>
        )}
      </div>

      {/* Add-character dialog */}
      {showAddMemberModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowAddMemberModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-background border border-border rounded-2xl max-w-md w-full max-h-[70vh] overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h2 className="text-xl font-bold">Add a character</h2>
              <button onClick={() => setShowAddMemberModal(false)} className="p-2 hover:bg-muted rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {availableSessions
                .filter(session => !groupChat?.sessions.find(s => s.session_id === Number(session.id)))
                .map((session) => (
                  <div
                    key={session.id}
                    onClick={() => handleAddMember(Number(session.id))}
                    className="flex items-center gap-3 p-3 hover:bg-muted rounded-lg cursor-pointer transition-colors"
                  >
                    <img
                      src={session.role?.avatar_url || session.role?.avatar}
                      alt={session.role?.name}
                      className="w-10 h-10 rounded-full"
                    />
                    <div className="flex-1">
                      <div className="font-medium">{session.role?.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {session.title || `Dialogue ${session.id}`}
                      </div>
                    </div>
                  </div>
                ))}
              {availableSessions.filter(s => !groupChat?.sessions.find(gs => gs.session_id === Number(s.id))).length === 0 && (
                <div className="text-center text-sm text-muted-foreground py-8">
                  No additional characters are available.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

