import {
  Alert,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
} from "@mantine/core";
import { useEffect, useRef, useState } from "react";

import { getSeedVocabPreview, seedVocab } from "../api/endpoints";
import type { SeedVocabPreview, SeedVocabReport } from "../api/types";
import {
  SEED_REQUEST_TIMEOUT_MS,
  describeSeedReport,
  parseSeedVocabError,
  seedButtonState,
} from "../lib/seedVocab";
import { useParentSession } from "../parent/ParentSession";
import { GRADE_SCOPE_OPTIONS } from "../setup/gradeScope";

export default function SeedVocabPanel() {
  const { unlocked } = useParentSession();
  const [preview, setPreview] = useState<SeedVocabPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [report, setReport] = useState<SeedVocabReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function loadPreview() {
    if (!unlocked) {
      return;
    }
    setPreviewLoading(true);
    try {
      const next = await getSeedVocabPreview();
      setPreview(next);
      setError(null);
    } catch (cause) {
      setError(parseSeedVocabError(cause));
    } finally {
      setPreviewLoading(false);
    }
  }

  useEffect(() => {
    if (!unlocked) {
      setPreview(null);
      setReport(null);
      setError(null);
      return;
    }
    void loadPreview();
  }, [unlocked]);

  if (!unlocked) {
    return null;
  }

  const gradeLabel =
    GRADE_SCOPE_OPTIONS.find((option) => option.value === preview?.band)?.label ??
    "未知档位";
  const buttonState = seedButtonState({
    unlocked,
    busy: busy || previewLoading,
    not_installed: preview?.not_installed ?? false,
  });
  const buttonDisabled = buttonState.disabled || preview === null;
  const buttonHint =
    preview === null
      ? previewLoading
        ? "正在读取课标词表…"
        : error
          ? "预览加载失败，请刷新页面后重试"
          : "正在准备灌库…"
      : buttonState.hint;

  async function runSeed() {
    if (!preview || buttonDisabled || busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setConfirmOpen(false);
    setError(null);
    setReport(null);
    try {
      const result = await seedVocab(SEED_REQUEST_TIMEOUT_MS);
      setReport(result);
      await loadPreview();
    } catch (cause) {
      setError(parseSeedVocabError(cause));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <Card withBorder>
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap">
          <Text fw={600}>课标词表灌库</Text>
          {preview && <Text size="sm">档位：{gradeLabel}</Text>}
        </Group>
        <Text size="sm" c="dimmed">
          按当前学段把课标词表新增到背诵池；已有词条会跳过，不覆盖手动内容，
          也不写入错题本或复习排期。
        </Text>
        {previewLoading && !preview ? (
          <Group gap="xs">
            <Loader size="sm" />
            <Text size="sm" c="dimmed">
              正在读取可灌数量…
            </Text>
          </Group>
        ) : preview ? (
          <Text size="sm">
            可灌 {preview.visible_total} 条 · 已灌 {preview.seeded_total} 条
          </Text>
        ) : null}
        {preview?.not_installed && (
          <Alert color="yellow" variant="light" title="未安装课标词表">
            当前安装中没有可用的课标词表，暂时不能灌库。
          </Alert>
        )}
        <Group align="center" wrap="wrap">
          <Button
            onClick={() => setConfirmOpen(true)}
            loading={busy}
            disabled={buttonDisabled}
          >
            灌入课标词表
          </Button>
          <Text size="sub" c="dimmed">
            {buttonHint}
          </Text>
        </Group>
        {error && (
          <Alert color="red" variant="light" title="课标词表操作失败">
            {error}
          </Alert>
        )}
        {report && (
          <Alert
            color="teal"
            variant="light"
            title="课标词表灌库完成"
            withCloseButton
            onClose={() => setReport(null)}
          >
            {describeSeedReport(report)}
          </Alert>
        )}
      </Stack>
      <Modal
        opened={confirmOpen}
        onClose={() => {
          if (!busy) {
            setConfirmOpen(false);
          }
        }}
        title="确认灌入课标词表"
        closeOnClickOutside={!busy}
      >
        <Stack gap="sm">
          <Text size="sm">
            当前档位为{gradeLabel}，可灌 {preview?.visible_total ?? 0} 条，
            已灌 {preview?.seeded_total ?? 0} 条。重复词会被跳过，已有条目不会覆盖。
          </Text>
          <Text size="sub" c="dimmed">
            慢机可能需要一些时间；若等待超时，再点一次是安全的（幂等）。
          </Text>
          <Group justify="flex-end">
            <Button
              variant="subtle"
              onClick={() => setConfirmOpen(false)}
              disabled={busy}
            >
              取消
            </Button>
            <Button onClick={() => void runSeed()} loading={busy} disabled={busy}>
              确认灌库
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Card>
  );
}
