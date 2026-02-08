
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Search, MoreVertical, Send, Paperclip, Smile, Mic, Phone, Video, 
  ArrowLeft, Settings, User, MessageCircle, RefreshCw, LogOut, 
  Shield, Bell, Database, Image, ChevronRight, Check, CheckCheck, Camera,
  Lock, Eye, Users, Slash, Smartphone, Music, Volume2, HardDrive, Wifi, CloudRain,
  Plus, History, PhoneIncoming, PhoneOutgoing, PhoneMissed, Info, Archive, Zap,
  MessageSquare, VolumeX, BellRing, Sparkles, Lightbulb, Globe, Activity, FileText, Download,
  X, CameraOff, UserPlus, Mail, MapPin, PlusCircle, Trash2, File, Music2, MapPinned, UserSquare2, PhoneOff,
  Languages
} from 'lucide-react';
import { Language, ThemeMode, Chat, Message, Dictionary } from './types';
import { TRANSLATIONS, MOCK_CHATS, MOCK_CALLS } from './constants';
import { geminiService } from './geminiService';

// --- Animated Circuit Background Component ---
const CircuitBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = canvas.width = canvas.offsetWidth;
    let height = canvas.height = canvas.offsetHeight;

    const particles: Particle[] = [];
    const particleCount = 40;
    const goldColor = '#d4af37';

    class Particle {
      x: number;
      y: number;
      speed: number;
      direction: number; // 0: Right, 1: Down, 2: Left, 3: Up
      history: { x: number; y: number }[];
      maxHistory: number;
      pulse: number;

      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.speed = 1 + Math.random() * 2;
        this.direction = Math.floor(Math.random() * 4);
        this.history = [];
        this.maxHistory = 20 + Math.random() * 30;
        this.pulse = 0;
      }

      update() {
        this.history.push({ x: this.x, y: this.y });
        if (this.history.length > this.maxHistory) this.history.shift();

        // Move in digital grid
        if (this.direction === 0) this.x += this.speed;
        else if (this.direction === 1) this.y += this.speed;
        else if (this.direction === 2) this.x -= this.speed;
        else if (this.direction === 3) this.y -= this.speed;

        // Randomly turn or reset
        if (Math.random() < 0.02) {
          this.direction = Math.floor(Math.random() * 4);
        }

        // Boundary check
        if (this.x < 0 || this.x > width || this.y < 0 || this.y > height) {
          this.x = Math.random() * width;
          this.y = Math.random() * height;
          this.history = [];
        }
        
        this.pulse += 0.1;
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.strokeStyle = `${goldColor}33`; // Faded gold for traces
        ctx.lineWidth = 1;
        if (this.history.length > 0) {
          ctx.moveTo(this.history[0].x, this.history[0].y);
          for (let i = 1; i < this.history.length; i++) {
            ctx.lineTo(this.history[i].x, this.history[i].y);
          }
        }
        ctx.stroke();

        // Moving Charge
        const head = this.history[this.history.length - 1];
        if (head) {
          ctx.beginPath();
          ctx.arc(head.x, head.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = goldColor;
          ctx.shadowBlur = 10 + Math.sin(this.pulse) * 5;
          ctx.shadowColor = goldColor;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        p.update();
        p.draw();
      });
      animationFrameId = requestAnimationFrame(animate);
    };

    const handleResize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };

    window.addEventListener('resize', handleResize);
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none opacity-40" />;
};

type SettingsSubView = 'main' | 'privacy' | 'notifications' | 'storage' | 'wallpaper' | 'updates_settings' | 'calls_settings';
type TabType = 'chats' | 'status' | 'calls';
type CallState = 'idle' | 'calling' | 'ringing' | 'ended';

interface NewContactData {
  name: string;
  phone: string;
  extraPhones: string[];
  emails: string[];
  address: string;
  avatar: string;
}

function App() {
  const [currentLang, setCurrentLang] = useState<Language>(Language.EN);
  const [theme, setTheme] = useState<ThemeMode>(ThemeMode.DARK_GOLD);
  const [activeTab, setActiveTab] = useState<TabType>('chats');
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [chats, setChats] = useState<Chat[]>(MOCK_CHATS);
  const [view, setView] = useState<'chats' | 'settings' | 'profile' | 'camera' | 'new-contact'>('chats');
  const [settingsSubView, setSettingsSubView] = useState<SettingsSubView>('main');
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showAttachments, setShowAttachments] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  
  const [callState, setCallState] = useState<CallState>('idle');
  const [callType, setCallType] = useState<'voice' | 'video'>('voice');
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ringtoneIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const [userName, setUserName] = useState('Rida Hamada');
  const [profileImage, setProfileImage] = useState('https://picsum.photos/seed/user123/200');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const contactPhotoRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);

  const [newContact, setNewContact] = useState<NewContactData>({
    name: '',
    phone: '',
    extraPhones: [''],
    emails: [''],
    address: '',
    avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png'
  });

  const [wallpaperDim, setWallpaperDim] = useState(20);

  const dict = TRANSLATIONS[currentLang];
  const isRtl = currentLang === Language.AR;

  const colors = useMemo(() => {
    const isDark = theme === ThemeMode.DARK_GOLD;
    return {
      bg: isDark ? 'bg-black' : 'bg-gray-50',
      surface: isDark ? 'bg-[#121212]' : 'bg-white',
      border: isDark ? 'border-[#333]' : 'border-gray-200',
      text: isDark ? 'text-white' : 'text-gray-900',
      textSecondary: isDark ? 'text-gray-400' : 'text-gray-500',
      gold: 'text-[#d4af37]',
      goldBg: 'bg-[#d4af37]',
      goldBorder: 'border-[#d4af37]',
      bubbleMe: isDark ? 'bg-[#d4af37] text-black' : 'bg-[#d4af37] text-black',
      bubbleOther: isDark ? 'bg-[#262626] text-white' : 'bg-white text-gray-800 shadow-sm border border-gray-100',
      input: isDark ? 'bg-[#2a2a2a] text-white' : 'bg-gray-100 text-gray-900',
    };
  }, [theme]);

  const playRoyalChime = () => {
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    const ctx = audioCtxRef.current;
    const playNote = (freq: number, startTime: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };
    const now = ctx.currentTime;
    playNote(659.25, now, 1.5);
    playNote(830.61, now + 0.2, 1.5);
    playNote(987.77, now + 0.4, 2.0);
    playNote(1318.51, now + 0.6, 2.5);
  };

  const startRingtone = () => {
    playRoyalChime();
    ringtoneIntervalRef.current = setInterval(playRoyalChime, 3000);
  };

  const stopRingtone = () => {
    if (ringtoneIntervalRef.current) {
      clearInterval(ringtoneIntervalRef.current);
      ringtoneIntervalRef.current = null;
    }
  };

  const handleSendMessage = async (customText?: string, asMe: boolean = true) => {
    const messageText = customText || inputText;
    if (!messageText.trim() || !activeChat) return;
    const newMessage: Message = { id: Date.now().toString(), senderId: asMe ? 'me' : 'other', text: messageText, timestamp: new Date(), isMe: asMe };
    const updatedMessages = [...activeChat.messages, newMessage];
    const updatedChat = { ...activeChat, messages: updatedMessages, lastMessage: messageText, time: 'Now' };
    setChats(prev => prev.map(c => c.id === activeChat.id ? updatedChat : c));
    setActiveChat(updatedChat);
    if (asMe && !customText) setInputText('');
    if (asMe && (activeChat.id.startsWith('vip') || activeChat.id === '1')) {
      setIsTyping(true);
      const responseText = await geminiService.generateResponse(messageText, updatedMessages.map(m => ({ text: m.text, isMe: m.isMe })));
      const aiResponse: Message = { id: (Date.now() + 1).toString(), senderId: 'ai', text: responseText, timestamp: new Date(), isMe: false };
      const finalChat = { ...activeChat, messages: [...updatedMessages, aiResponse], lastMessage: responseText, time: 'Now' };
      setChats(prev => prev.map(c => c.id === activeChat.id ? finalChat : c));
      setActiveChat(finalChat);
      setIsTyping(false);
    }
  };

  const handleMissedCallAutomatedResponse = (chat: Chat) => {
    const missedMsgText = isRtl ? "مكالمة لم يرد عليها" : currentLang === Language.FR ? "Appel manqué" : "Missed call";
    handleSendMessage(missedMsgText, true);
    setTimeout(() => {
      const responseText = currentLang === Language.AR 
        ? `شكراً لاتصالك بي. لا تقلق يا Rida Hamada، سأعاود الاتصال بك لاحقاً. شكراً لوقتك.`
        : currentLang === Language.FR
        ? `Merci pour votre appel. Ne vous inquiétez pas, Rida Hamada, je vous rappellerai plus tard. Merci pour votre temps.`
        : `Thank you for calling me. Don't worry Rida Hamada, I will call you back later. Thank you for your time.`;
      const aiMsg: Message = { id: (Date.now() + 500).toString(), senderId: 'other', text: responseText, timestamp: new Date(), isMe: false };
      const finalChat = { ...chat, messages: [...chat.messages, { id: Date.now().toString(), senderId: 'me', text: missedMsgText, timestamp: new Date(), isMe: true }, aiMsg], lastMessage: responseText, time: 'Now' };
      setChats(prev => prev.map(c => c.id === chat.id ? finalChat : c));
      if (activeChat?.id === chat.id) setActiveChat(finalChat);
    }, 1000);
  };

  const initiateCall = (type: 'voice' | 'video') => {
    setCallType(type);
    setCallState('calling');
    setTimeout(() => {
      setCallState('ringing');
      startRingtone();
    }, 1500);
    callTimerRef.current = setTimeout(() => {
      setCallState('ended');
      stopRingtone();
      setTimeout(() => {
        setCallState('idle');
        if (activeChat) handleMissedCallAutomatedResponse(activeChat);
      }, 2000);
    }, 10000);
  };

  const endCall = () => {
    if (callTimerRef.current) clearTimeout(callTimerRef.current);
    stopRingtone();
    setCallState('idle');
  };

  const toggleLanguage = (lang: Language) => {
    setCurrentLang(lang);
    setShowLangMenu(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeChat) {
      handleSendMessage(`Sent a file: ${file.name}`);
      setShowAttachments(false);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      setStream(mediaStream);
      setView('camera');
      if (videoRef.current) videoRef.current.srcObject = mediaStream;
    } catch (err) {
      alert("Could not access camera.");
    }
  };

  const stopCamera = () => {
    if (stream) stream.getTracks().forEach(track => track.stop());
    setStream(null);
    setView('chats');
  };

  const handleSaveContact = () => {
    if (!newContact.name || !newContact.phone) return;
    const newChat: Chat = { id: Date.now().toString(), name: newContact.name, avatar: newContact.avatar, lastMessage: "New Chat", time: "Just now", unreadCount: 0, online: false, messages: [] };
    setChats([newChat, ...chats]);
    setView('chats');
    setNewContact({ name: '', phone: '', extraPhones: [''], emails: [''], address: '', avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png' });
  };

  return (
    <div className={`flex h-screen w-full overflow-hidden ${colors.bg} ${colors.text} ${isRtl ? 'rtl' : ''}`}>
      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onloadend = () => setProfileImage(reader.result as string);
          reader.readAsDataURL(file);
        }
      }} />
      <input type="file" ref={attachmentInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileUpload} />
      <input type="file" ref={documentInputRef} className="hidden" onChange={handleFileUpload} />

      {/* Main Sidebar (Left) */}
      <div className={`flex flex-col w-full md:w-[400px] h-full ${colors.surface} border-r ${colors.border} ${activeChat ? 'hidden md:flex' : ''}`}>
        <div className={`p-4 flex items-center justify-between border-b ${colors.border} relative`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#d4af37]" onClick={() => setView('profile')}>
              <img src={profileImage} alt="Profile" className="w-full h-full object-cover cursor-pointer" />
            </div>
            <h1 className="text-xl font-bold text-[#d4af37]">GoldenChat</h1>
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <Globe 
                className={`w-6 h-6 cursor-pointer hover:text-[#d4af37] transition-colors ${showLangMenu ? 'text-[#d4af37]' : ''}`} 
                onClick={() => setShowLangMenu(!showLangMenu)} 
              />
              {showLangMenu && (
                <div className={`absolute top-10 ${isRtl ? 'left-0' : 'right-0'} bg-[#1a1a1a] border border-[#d4af37]/30 rounded-xl py-2 w-32 shadow-2xl z-[60] animate-slide-up`}>
                  <button onClick={() => toggleLanguage(Language.EN)} className="w-full px-4 py-2 text-left text-sm hover:bg-[#d4af37]/20 hover:text-[#d4af37] transition-colors flex items-center gap-2">🇬🇧 English</button>
                  <button onClick={() => toggleLanguage(Language.FR)} className="w-full px-4 py-2 text-left text-sm hover:bg-[#d4af37]/20 hover:text-[#d4af37] transition-colors flex items-center gap-2">🇫🇷 Français</button>
                  <button onClick={() => toggleLanguage(Language.AR)} className="w-full px-4 py-2 text-right text-sm hover:bg-[#d4af37]/20 hover:text-[#d4af37] transition-colors flex items-center justify-end gap-2">العربية 🇸🇦</button>
                </div>
              )}
            </div>
            <UserPlus className="w-6 h-6 cursor-pointer hover:text-[#d4af37]" onClick={() => setView('new-contact')} />
            <Camera className="w-6 h-6 cursor-pointer hover:text-[#d4af37]" onClick={startCamera} />
            <Search className="w-6 h-6 cursor-pointer hover:text-[#d4af37]" />
            <MoreVertical className="w-6 h-6 cursor-pointer hover:text-[#d4af37]" onClick={() => { setView('settings'); setSettingsSubView('main'); }} />
          </div>
        </div>

        <div className={`flex justify-around border-b ${colors.border} text-sm font-medium`}>
          {(['chats', 'status', 'calls'] as TabType[]).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-3 transition-all ${activeTab === tab ? 'border-b-2 border-[#d4af37] text-[#d4af37]' : 'text-gray-500 hover:text-[#d4af37]'}`}>{dict[tab as keyof Dictionary]}</button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {activeTab === 'chats' && chats.map(chat => (
            <div key={chat.id} onClick={() => setActiveChat(chat)} className={`flex items-center gap-4 p-4 cursor-pointer hover:${theme === ThemeMode.DARK_GOLD ? 'bg-[#1a1a1a]' : 'bg-gray-100'}`}>
              <div className="relative">
                <img src={chat.avatar} className="w-14 h-14 rounded-full border border-gray-800 object-cover" />
                {chat.online && <div className="absolute bottom-0 right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-black" />}
              </div>
              <div className="flex-1 border-b border-gray-800 pb-2">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-semibold">{chat.name}</h3>
                  <span className="text-xs text-gray-500">{chat.time}</span>
                </div>
                <p className="text-sm text-gray-400 truncate w-48">{chat.lastMessage}</p>
              </div>
            </div>
          ))}

          {activeTab === 'status' && (
            <div className="p-4 space-y-6">
              <div className="flex items-center gap-4">
                <div className="relative cursor-pointer" onClick={startCamera}>
                  <img src={profileImage} className="w-14 h-14 rounded-full border-2 border-[#d4af37] p-0.5 object-cover" />
                  <div className="absolute bottom-0 right-0 bg-[#d4af37] rounded-full p-1 border-2 border-black"><Plus className="w-3 h-3 text-black" /></div>
                </div>
                <div><h3 className="font-bold">My Status</h3><p className="text-gray-500 text-xs">Tap to add status</p></div>
              </div>
              <div className="text-[#d4af37] text-xs font-bold uppercase tracking-widest">Recent Updates</div>
              <div className="space-y-4">
                {chats.slice(0, 5).map(chat => (
                  <StatusItem key={chat.id} name={chat.name} time={chat.time} img={chat.avatar} />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'calls' && (
            <div className="p-4 space-y-4">
              {MOCK_CALLS.map((call, idx) => (
                <CallItem key={idx} {...call} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col h-full relative ${!activeChat ? 'hidden md:flex' : ''}`}>
        {activeChat ? (
          <>
            <div className={`p-4 flex items-center justify-between ${colors.surface} border-b ${colors.border} z-10`}>
              <div className="flex items-center gap-3">
                <ArrowLeft className="md:hidden w-6 h-6 cursor-pointer" onClick={() => setActiveChat(null)} />
                <img src={activeChat.avatar} className="w-10 h-10 rounded-full object-cover" />
                <div><h3 className="font-bold">{activeChat.name}</h3><p className="text-xs text-green-500">{activeChat.online ? dict.online : 'offline'}</p></div>
              </div>
              <div className="flex items-center gap-5 text-[#d4af37]">
                <Video className="w-5 h-5 cursor-pointer" onClick={() => initiateCall('video')} />
                <Phone className="w-5 h-5 cursor-pointer" onClick={() => initiateCall('voice')} />
                <MoreVertical className="w-5 h-5 cursor-pointer text-white" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3" style={{ backgroundImage: `linear-gradient(rgba(0,0,0,${0.7 + wallpaperDim/100}), rgba(0,0,0,${0.7 + wallpaperDim/100})), url("https://www.transparenttextures.com/patterns/cubes.png")` }}>
              {activeChat.messages.length > 0 ? activeChat.messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] px-4 py-2 rounded-2xl ${msg.isMe ? colors.bubbleMe : colors.bubbleOther}`}>
                    <p className="text-sm">{msg.text}</p>
                    <div className="flex justify-end items-center gap-1 mt-1"><span className="text-[10px] opacity-60">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>{msg.isMe && <CheckCheck className="w-3 h-3 text-blue-500" />}</div>
                  </div>
                </div>
              )) : (
                <div className="flex-1 flex items-center justify-center opacity-30 flex-col gap-4">
                  <Lock className="w-12 h-12" />
                  <p className="text-xs max-w-[200px] text-center">Messages and calls are end-to-end encrypted.</p>
                </div>
              )}
              {isTyping && <div className="flex justify-start"><div className={`${colors.bubbleOther} px-4 py-2 rounded-2xl text-xs italic animate-pulse`}>Typing...</div></div>}
            </div>
            <div className={`p-4 ${colors.surface} border-t ${colors.border} relative`}>
              {showAttachments && (
                <div className={`absolute bottom-20 ${isRtl ? 'right-4' : 'left-4'} bg-[#1a1a1a] border border-[#d4af37]/30 rounded-2xl p-4 grid grid-cols-3 gap-6 shadow-2xl z-50 animate-slide-up`}>
                  <AttachmentOption icon={<FileText className="text-blue-500" />} label="Doc" onClick={() => documentInputRef.current?.click()} />
                  <AttachmentOption icon={<Camera className="text-red-500" />} label="Camera" onClick={startCamera} />
                  <AttachmentOption icon={<Image className="text-purple-500" />} label="Gallery" onClick={() => attachmentInputRef.current?.click()} />
                  <AttachmentOption icon={<Music2 className="text-orange-500" />} label="Audio" onClick={() => {}} />
                  <AttachmentOption icon={<MapPinned className="text-green-500" />} label="Location" onClick={() => {}} />
                  <AttachmentOption icon={<UserSquare2 className="text-blue-400" />} label="Contact" onClick={() => setView('new-contact')} />
                </div>
              )}
              <div className="flex items-center gap-3">
                <div className={`flex-1 flex items-center gap-3 px-4 py-2 rounded-3xl ${colors.input}`}>
                  <Smile className="w-6 h-6 text-gray-500 cursor-pointer" />
                  <Paperclip className={`w-5 h-5 cursor-pointer transition-colors ${showAttachments ? 'text-[#d4af37]' : 'text-gray-500'}`} onClick={() => setShowAttachments(!showAttachments)} />
                  <input type="text" value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder={dict.typeMessage} className="bg-transparent border-none outline-none w-full" />
                  <Camera className="w-5 h-5 text-gray-500 cursor-pointer" onClick={startCamera} />
                </div>
                <button onClick={() => handleSendMessage()} className={`p-3 rounded-full ${colors.goldBg} text-black active:scale-90 transition-transform`}><Send /></button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-10 relative overflow-hidden">
            {/* --- Digital Circuit Background --- */}
            <CircuitBackground />
            
            <div className="z-10 flex flex-col items-center">
              <div className="w-32 h-32 rounded-full bg-black/80 border-2 border-[#d4af37] flex items-center justify-center mb-6 shadow-[0_0_50px_#d4af3744] backdrop-blur-sm"><Zap className="w-16 h-16 text-[#d4af37]" /></div>
              <h2 className="text-4xl font-bold mb-2 text-[#d4af37] tracking-wider">GoldenChat</h2>
              <p className="text-gray-400 max-w-sm text-lg font-light">Elite experience at your fingertips.<br /><span className="text-[#d4af37]/70">Select a contact to begin your luxury session.</span></p>
            </div>
          </div>
        )}
      </div>

      {/* Call Overlays and other full-screen views remain identical */}
      {callState !== 'idle' && activeChat && (
        <div className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-center p-10 animate-fade-in">
          <div className="flex-1 flex flex-col items-center justify-center gap-8 text-center">
            <div className="relative">
              <div className={`absolute -inset-6 rounded-full border border-[#d4af37]/20 animate-ping ${callState === 'ringing' ? 'block' : 'hidden'}`}></div>
              <img src={activeChat.avatar} className="w-40 h-40 rounded-full border-4 border-[#d4af37] shadow-[0_0_60px_rgba(212,175,55,0.4)] object-cover" />
            </div>
            <div>
              <h2 className="text-4xl font-bold text-white mb-2">{activeChat.name}</h2>
              <p className={`text-xl font-medium tracking-[0.2em] uppercase transition-all ${callState === 'ringing' ? 'text-[#d4af37] animate-pulse' : 'text-gray-500'}`}>
                {callState === 'calling' ? 'Calling...' : callState === 'ringing' ? 'Ringing Royal...' : 'Call Ended'}
              </p>
            </div>
          </div>
          <div className="p-10 flex gap-12">
            <button className="p-7 rounded-full bg-gray-900/50 border border-white/10 text-white hover:bg-gray-800 transition-colors"><Mic className="w-10 h-10" /></button>
            <button onClick={endCall} className="p-8 rounded-full bg-red-600 text-white hover:bg-red-700 transition-all hover:scale-110 active:scale-95 shadow-[0_0_40px_rgba(220,38,38,0.5)]"><PhoneOff className="w-12 h-12" /></button>
            <button className="p-7 rounded-full bg-gray-900/50 border border-white/10 text-white hover:bg-gray-800 transition-colors"><Volume2 className="w-10 h-10" /></button>
          </div>
        </div>
      )}

      {view === 'camera' && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          <div className="p-4 flex items-center justify-between text-white border-b border-white/10">
            <button onClick={stopCamera} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X className="w-8 h-8" /></button>
            <div className="font-bold text-[#d4af37] tracking-widest">GOLDEN CAMERA</div>
            <MoreVertical className="w-8 h-8" />
          </div>
          <div className="flex-1 relative flex items-center justify-center overflow-hidden">
            <video ref={videoRef} autoPlay playsInline className="h-full w-full object-cover md:rounded-3xl border-4 border-[#d4af37]/20" />
          </div>
          <div className="p-10 flex items-center justify-center gap-12 bg-black/80 backdrop-blur-md">
            <button className="w-24 h-24 rounded-full border-4 border-[#d4af37] p-1 group" onClick={() => { handleSendMessage("Photo sent"); stopCamera(); }}>
              <div className="w-full h-full rounded-full bg-white group-active:scale-90 transition-transform shadow-[0_0_30px_#d4af37]"></div>
            </button>
          </div>
        </div>
      )}

      {view === 'new-contact' && (
        <div className={`fixed inset-0 z-50 flex flex-col ${colors.bg}`}>
          <div className={`p-4 flex items-center justify-between border-b ${colors.border} ${colors.surface}`}>
            <div className="flex items-center gap-4"><ArrowLeft className="w-6 h-6 cursor-pointer" onClick={() => setView('chats')} /><h2 className="text-xl font-bold">New Contact</h2></div>
            <button onClick={handleSaveContact} className={`px-6 py-2 rounded-lg ${colors.goldBg} text-black font-bold text-sm uppercase`}>Save</button>
          </div>
          <div className="flex-1 overflow-y-auto w-full max-w-2xl mx-auto p-6 space-y-8">
            <div className="flex flex-col items-center gap-4">
              <div className="relative group">
                <img src={newContact.avatar} className="w-32 h-32 rounded-full border-4 border-[#d4af37] object-cover shadow-2xl" />
                <button onClick={() => contactPhotoRef.current?.click()} className="absolute bottom-1 right-1 bg-[#d4af37] p-2 rounded-full text-black"><Camera className="w-5 h-5" /></button>
                <input type="file" ref={contactPhotoRef} className="hidden" accept="image/*" onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => setNewContact({...newContact, avatar: reader.result as string});
                    reader.readAsDataURL(file);
                  }
                }} />
              </div>
            </div>
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 focus-within:border-[#d4af37] transition-all">
                <User className="w-5 h-5 text-[#d4af37]" /><input type="text" placeholder="Full Name" className="bg-transparent border-none outline-none w-full text-lg" value={newContact.name} onChange={(e) => setNewContact({...newContact, name: e.target.value})} />
              </div>
              <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10 focus-within:border-[#d4af37] transition-all">
                <Smartphone className="w-5 h-5 text-[#d4af37]" /><input type="tel" placeholder="Phone" className="bg-transparent border-none outline-none w-full" value={newContact.phone} onChange={(e) => setNewContact({...newContact, phone: e.target.value})} />
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'settings' && (
        <div className={`fixed inset-0 z-50 flex flex-col ${colors.bg}`}>
          <div className={`p-4 flex items-center gap-4 border-b ${colors.border} ${colors.surface}`}>
            <ArrowLeft className="w-6 h-6 cursor-pointer" onClick={() => { if (settingsSubView === 'main') setView('chats'); else setSettingsSubView('main'); }} />
            <h2 className="text-xl font-bold capitalize">{settingsSubView.replace('_', ' ')}</h2>
          </div>
          <div className="flex-1 overflow-y-auto max-w-2xl mx-auto w-full p-6 space-y-4">
             {settingsSubView === 'main' && (
              <div className="space-y-4">
                <div className="flex items-center gap-5 p-5 mb-6 cursor-pointer hover:bg-white/5 rounded-2xl border border-[#d4af37]/30" onClick={() => setView('profile')}>
                  <img src={profileImage} className="w-20 h-20 rounded-full border-2 border-[#d4af37] object-cover" />
                  <div><h3 className="font-bold text-xl">{userName}</h3><p className="text-[#d4af37] text-sm font-semibold tracking-widest uppercase">Elite Royalty ✨</p></div>
                </div>
                <SettingsItem icon={<Shield />} title="Privacy" subtitle="Security, fingerprints, privacy" onClick={() => setSettingsSubView('privacy')} colors={colors} />
                <SettingsItem icon={<BellRing />} title="Notifications" subtitle="Tones, priority, groups" onClick={() => setSettingsSubView('notifications')} colors={colors} />
                <SettingsItem icon={<Database />} title="Storage" subtitle="Network, auto-save, quality" onClick={() => setSettingsSubView('storage')} colors={colors} />
                <SettingsItem icon={<Image />} title="Wallpaper" subtitle="Luxury backgrounds" onClick={() => setSettingsSubView('wallpaper')} colors={colors} />
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'profile' && (
        <div className={`fixed inset-0 z-50 flex flex-col ${colors.bg}`}>
          <div className={`p-4 flex items-center gap-4 border-b ${colors.border} ${colors.surface}`}>
            <ArrowLeft className="w-6 h-6 cursor-pointer" onClick={() => setView('chats')} />
            <h2 className="text-xl font-bold">Profile</h2>
          </div>
          <div className="flex-1 flex flex-col items-center pt-10">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <img src={profileImage} alt="Large Profile" className="w-56 h-56 rounded-full border-4 border-[#d4af37] shadow-[0_0_50px_rgba(212,175,55,0.3)] object-cover" />
              <div className="absolute inset-0 bg-black/40 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><Camera className="w-10 h-10 text-white mb-2" /><p className="text-white text-xs font-bold uppercase">Change Photo</p></div>
            </div>
            <div className="w-full max-w-md p-8 space-y-10 text-center">
              <input type="text" value={userName} onChange={(e) => setUserName(e.target.value)} className="text-3xl font-bold bg-transparent border-b-2 border-[#d4af37] w-full outline-none pb-2 text-center" />
              <div className="space-y-6">
                <div><label className="text-[#d4af37] text-xs font-bold uppercase tracking-[0.3em]">Status</label><p className="border-b border-gray-700 py-3 text-lg">Living the Golden Life ✨</p></div>
                <div><label className="text-[#d4af37] text-xs font-bold uppercase tracking-[0.3em]">Phone</label><p className="border-b border-gray-700 py-3 text-lg">+966 5X XXX XXXX</p></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-components
function AttachmentOption({ icon, label, onClick }: { icon: any, label: string, onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 group">
      <div className="p-5 rounded-full bg-white/5 group-hover:bg-[#d4af37]/20 transition-all border border-white/5 group-hover:border-[#d4af37]/40 shadow-xl group-active:scale-90">{icon}</div>
      <span className="text-xs text-gray-400 group-hover:text-white transition-colors">{label}</span>
    </button>
  );
}

function StatusItem({ name, time, img }: { name: string, time: string, img: string }) {
  return (
    <div className="flex items-center gap-4 cursor-pointer mb-4 hover:bg-white/5 p-3 rounded-2xl transition-all border border-transparent hover:border-white/5">
      <div className="w-16 h-16 rounded-full border-2 border-dashed border-[#d4af37] p-1"><img src={img} className="w-full h-full rounded-full object-cover" /></div>
      <div><h4 className="font-bold text-base">{name}</h4><p className="text-gray-500 text-sm">{time}</p></div>
    </div>
  );
}

function CallItem({ name, time, incoming, missed, video }: { name: string, time: string, incoming: boolean, missed?: boolean, video: boolean }) {
  return (
    <div className="flex items-center justify-between py-3 px-5 hover:bg-white/5 rounded-2xl transition-all border border-transparent hover:border-white/5 mb-2">
      <div className="flex items-center gap-4">
        <img src={`https://picsum.photos/seed/${name}/100`} className="w-14 h-14 rounded-full object-cover shadow-lg" />
        <div>
          <h4 className={`font-bold text-base ${missed ? 'text-red-500' : ''}`}>{name}</h4>
          <div className="flex items-center gap-2 text-sm text-gray-500">{incoming ? <PhoneIncoming className="w-4 h-4 text-green-500" /> : <PhoneOutgoing className="w-4 h-4 text-[#d4af37]" />}<span>{time}</span></div>
        </div>
      </div>
      <div className="text-[#d4af37] hover:scale-110 transition-transform cursor-pointer">{video ? <Video className="w-7 h-7" /> : <Phone className="w-7 h-7" />}</div>
    </div>
  );
}

function SettingsItem({ icon, title, subtitle, colors, onClick }: { icon: any, title: string, subtitle: string, colors: any, onClick: () => void }) {
  return (
    <div onClick={onClick} className="flex items-center gap-6 p-5 cursor-pointer hover:bg-white/5 rounded-2xl transition-all border border-white/5 hover:border-[#d4af37]/30">
      <div className="text-[#d4af37] w-8 h-8 flex items-center justify-center">{icon}</div>
      <div className="flex-1"><h4 className="font-bold text-lg">{title}</h4><p className="text-gray-500 text-sm">{subtitle}</p></div>
      <ChevronRight className="w-6 h-6 text-gray-700" />
    </div>
  );
}

export default App;
