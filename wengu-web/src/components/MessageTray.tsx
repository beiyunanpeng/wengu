import {
  Affix,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  Stack,
  Text,
} from "@mantine/core";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { getActivePomodoro, getDashboard } from "../api/endpoints";
import type { ActivePomodoroResponse, DashboardResponse } from "../api/types";

interface TrayItem {
  key: string;
  label: string;
  to?: string;
}

// U6 消息盒子（P8-42）：左下角常驻、只读聚合，不做打断式弹窗。
// 数据源全部复用现有端点（dashboard + 番茄 active 的 remind 配置），不新造提醒事实。
function buildItems(
  dashboard: DashboardResponse,
  pomodoro: ActivePomodoroResponse | null,
): TrayItem[] {
  const items: TrayItem[] = [];

  if (dashboard.due.overdue > 0) {
    items.push({
      key: "overdue",
      label: `复习逾期 ${dashboard.due.overdue} 道`,
      to: "/review",
    });
  }
  if (dashboard.due.today > 0) {
    items.push({
      key: "today",
      label: `今日到期复习 ${dashboard.due.today} 道`,
      to: "/review",
    });
  }
  if (dashboard.recitations_today > 0) {
    items.push({
      key: "recitation",
      label: `今日背诵 ${dashboard.recitations_today}/${dashboard.recitation_limit} 条`,
      to: "/recitations",
    });
  }

  const session = pomodoro?.session;
  if (pomodoro && session && session.planned_minutes > 0) {
    const remainingPct = Math.round(
      (session.remaining_seconds / (session.planned_minutes * 60)) * 100,
    );
    if (remainingPct <= pomodoro.remind_below_pct) {
      items.push({
        key: "focus",
        label:
          remainingPct <= pomodoro.urgent_below_pct
            ? `专注剩余不足 ${remainingPct}%，尽快收尾`
            : `专注剩余 ${remainingPct}%，记得留时间收尾`,
      });
    }
  }

  return items;
}

export default function MessageTray() {
  const location = useLocation();
  const [items, setItems] = useState<TrayItem[]>([]);
  const [open, setOpen] = useState(false);

  async function refresh() {
    try {
      const [dashboard, pomodoro] = await Promise.all([
        getDashboard(),
        getActivePomodoro().catch(() => null),
      ]);
      setItems(buildItems(dashboard, pomodoro));
    } catch {
      // 消息盒子是旁路展示：取数失败保持安静，不打断当前操作。
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  if (!open && items.length === 0) {
    return null;
  }

  return (
    <Affix position={{ bottom: 16, left: 16 }} zIndex={300}>
      <Card
        withBorder
        shadow="md"
        padding="sm"
        bg="var(--mantine-color-body)"
      >
        <Stack gap={6}>
          <Group justify="space-between" align="center" wrap="nowrap">
            <Text fw={600}>消息</Text>
            <Group gap="xs" wrap="nowrap">
              {items.length > 0 && (
                <Badge variant="light">{items.length} 条</Badge>
              )}
              <Button
                variant="subtle"
                onClick={() => {
                  if (!open) {
                    void refresh();
                  }
                  setOpen((value) => !value);
                }}
              >
                {open ? "收起" : "展开"}
              </Button>
            </Group>
          </Group>
          {open && (
            <Stack gap={4}>
              {items.length === 0 && <Text c="dimmed">暂无提醒</Text>}
              {items.map((item) =>
                item.to ? (
                  <Anchor key={item.key} component={Link} to={item.to}>
                    {item.label}
                  </Anchor>
                ) : (
                  <Text key={item.key}>{item.label}</Text>
                ),
              )}
            </Stack>
          )}
        </Stack>
      </Card>
    </Affix>
  );
}
