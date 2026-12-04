import {
  Alert,
  Button,
  Card,
  Group,
  Modal,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useState } from "react";

import { errorMessage } from "../api/client";
import { clearPractice } from "../api/endpoints";
import { useParentSession } from "../parent/ParentSession";

export default function ParentPage() {
  const { unlocked } = useParentSession();
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const [clearedCount, setClearedCount] = useState<number | null>(null);

  async function handleClearPractice() {
    if (clearing) {
      return;
    }
    setClearing(true);
    setClearError(null);
    try {
      const response = await clearPractice();
      setClearedCount(response.deleted);
      setClearOpen(false);
    } catch (cause) {
      setClearError(errorMessage(cause));
    } finally {
      setClearing(false);
    }
  }

  return (
    <Stack gap="md">
      <Title order={2}>家长区</Title>
      <Text size="sm" c="dimmed">
        维护功能集中于此。背诵维护、组卷等将随后续票迁入，当前先落位练习记录清理。
      </Text>
      {/* 锁定提示用三元式而非取反短路：守卫全文禁止取反门控字面，防止操作区门控被反转。 */}
      {!unlocked ? (
        <Alert color="gray" variant="light" title="需家长解锁">
          请在右上角输入家长 PIN 解锁后使用本页维护功能。
        </Alert>
      ) : null}
      {unlocked && (
        <>
          <Card withBorder>
            <Stack gap="xs">
              <Group justify="space-between" align="flex-start" wrap="wrap">
                <Text size="sm">
                  清空全部变式/加练记录（含历史）。错题本、掌握度、复习排期与打卡不受影响。
                </Text>
                <Button
                  size="xs"
                  color="red"
                  variant="light"
                  onClick={() => setClearOpen(true)}
                >
                  清空练习记录
                </Button>
              </Group>
              {clearedCount !== null && (
                <Alert color="green" variant="light">
                  已清空 {clearedCount} 条练习记录。
                </Alert>
              )}
            </Stack>
          </Card>
          <Modal
            opened={clearOpen}
            onClose={() => setClearOpen(false)}
            title="清空练习记录"
          >
            <Stack gap="sm">
              <Text size="sm">
                将删除全部变式/加练记录（含历史），此操作不可撤销。错题本、掌握度、
                复习排期与打卡不受影响。
              </Text>
              {clearError && (
                <Alert color="red" variant="light">
                  {clearError}
                </Alert>
              )}
              <Group justify="flex-end">
                <Button variant="subtle" onClick={() => setClearOpen(false)}>
                  取消
                </Button>
                <Button
                  color="red"
                  onClick={() => void handleClearPractice()}
                  loading={clearing}
                >
                  确认清空
                </Button>
              </Group>
            </Stack>
          </Modal>
        </>
      )}
    </Stack>
  );
}