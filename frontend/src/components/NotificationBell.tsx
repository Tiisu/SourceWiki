import { useState, useEffect } from "react";
import { Bell } from "lucide-react";
import { notificationApi } from "../lib/api";
import { NotificationDropdown } from "./NotificationDropdown";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";
import "./NotificationBell.css";

export const NotificationBell: React.FC = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const fetchUnreadCount = async () => {
    try {
      const response = await notificationApi.getUnreadCount();
      setUnreadCount(response.count);
    } catch (error) {
      console.error("Failed to fetch unread count:", error);
    }
  };

  useEffect(() => {
    fetchUnreadCount();

    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleNotificationRead = () => {
    // Refresh count when a notification is read
    fetchUnreadCount();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="notification-bell" aria-label="Notifications">
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="notification-dropdown-content" align="end">
        <NotificationDropdown 
          onNotificationRead={handleNotificationRead}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
};
