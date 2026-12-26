import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  fetchCollabNotifications,
  fetchGroups,
  fetchMe,
  fetchRequests,
  fetchResources,
  fetchRooms,
  fetchStudents,
  fetchUnreadDm,
  getStoredToken,
  getWebSocketUrl,
  loginStudent,
  markAllCollabNotifsRead,
  markCollabNotifRead,
  registerStudent,
  setStoredToken,
} from '../services/collabApi';

const CollabContext = createContext(null);

export function CollabProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  const [rooms, setRooms] = useState([]);
  const [students, setStudents] = useState([]);
  const [requests, setRequests] = useState({ invites: [], join_requests: [] });
  const [groups, setGroups] = useState([]);
  const [resources, setResources] = useState([]);
  const [unreadDm, setUnreadDm] = useState({});
  const [collabNotifications, setCollabNotifications] = useState([]);

  const wsRef = useRef(null);
  const listenersRef = useRef(new Set());

  const subscribeWs = useCallback((fn) => {
    listenersRef.current.add(fn);
    return () => listenersRef.current.delete(fn);
  }, []);

  const sendWsEvent = useCallback((payload) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const refreshCollabData = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const [rm, st, rq, gr, rs, dm, nf] = await Promise.all([
        fetchRooms(),
        fetchStudents(),
        fetchRequests(),
        fetchGroups(),
        fetchResources(),
        fetchUnreadDm(),
        fetchCollabNotifications(),
      ]);
      setRooms(rm.rooms || []);
      setStudents(st.users || []);
      setRequests({
        invites: rq.invites || [],
        join_requests: rq.join_requests || [],
      });
      setGroups(gr.groups || []);
      setResources(rs.resources || []);
      setUnreadDm(dm.unread || {});
      setCollabNotifications(nf.notifications || []);
    } catch {
      // Ignore transient errors
    }
  }, []);

  // Restore session on mount
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    fetchMe()
      .then((res) => {
        setUser(res.user);
        refreshCollabData();
      })
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, [refreshCollabData]);

  // WebSocket lifecycle with exponential backoff reconnection
  useEffect(() => {
    const token = getStoredToken();
    if (!user || !token) return undefined;

    let cancelled = false;
    let retryDelay = 1000;
    let retryTimer = null;

    const connect = () => {
      if (cancelled) return;
      const ws = new WebSocket(getWebSocketUrl(token));
      wsRef.current = ws;

      ws.onopen = () => {
        retryDelay = 1000;
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'presence') {
            setOnlineUserIds(msg.online_user_ids || []);
          } else if (msg.type === 'notification' && msg.notification) {
            setCollabNotifications((prev) => [msg.notification, ...prev]);
            refreshCollabData();
          } else if (msg.type === 'dm_message' && msg.message) {
            if (msg.message.sender_id !== user.id) {
              const sid = String(msg.message.sender_id);
              setUnreadDm((prev) => ({ ...prev, [sid]: (prev[sid] || 0) + 1 }));
            }
          }
          listenersRef.current.forEach((fn) => fn(msg));
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!cancelled) {
          retryTimer = setTimeout(connect, retryDelay);
          retryDelay = Math.min(15000, retryDelay * 2);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
      setWsConnected(false);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [user, refreshCollabData]);

  const register = useCallback(
    async (payload) => {
      const res = await registerStudent(payload);
      setStoredToken(res.token);
      setUser(res.user);
      await refreshCollabData();
      return res.user;
    },
    [refreshCollabData]
  );

  const login = useCallback(
    async (payload) => {
      const res = await loginStudent(payload);
      setStoredToken(res.token);
      setUser(res.user);
      await refreshCollabData();
      return res.user;
    },
    [refreshCollabData]
  );

  const logout = useCallback(() => {
    setStoredToken('');
    setUser(null);
    setOnlineUserIds([]);
    setRooms([]);
    setStudents([]);
    setGroups([]);
    setResources([]);
    setCollabNotifications([]);
  }, []);

  const readCollabNotif = useCallback(async (id) => {
    await markCollabNotifRead(id);
    setCollabNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
    );
  }, []);

  const readAllCollabNotifs = useCallback(async () => {
    await markAllCollabNotifsRead();
    setCollabNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  }, []);

  return (
    <CollabContext.Provider
      value={{
        user,
        authLoading,
        onlineUserIds,
        wsConnected,
        rooms,
        students,
        requests,
        groups,
        resources,
        unreadDm,
        setUnreadDm,
        collabNotifications,
        register,
        login,
        logout,
        refreshCollabData,
        subscribeWs,
        sendWsEvent,
        readCollabNotif,
        readAllCollabNotifs,
      }}
    >
      {children}
    </CollabContext.Provider>
  );
}

export function useCollab() {
  const ctx = useContext(CollabContext);
  if (!ctx) {
    throw new Error('useCollab must be used inside CollabProvider');
  }
  return ctx;
}
