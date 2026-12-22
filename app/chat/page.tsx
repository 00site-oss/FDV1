"use client";

import AppShell from "@/components/AppShell";
import ChatPanel from "@/components/chat/ChatPanel";

export default function ChatPage() {
  return (
    <AppShell anyRole>
      <ChatPanel variant="page" />
    </AppShell>
  );
}
