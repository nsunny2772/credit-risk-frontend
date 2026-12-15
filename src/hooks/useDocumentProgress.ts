import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { deserialize } from "serializr";

import {
  DOCUMENT_PROGRESS_EVENTS,
  DOCUMENT_PROGRESS_TERMINAL_STATUSES,
} from "@src/constants/workbench.constants";
import { QueryKey } from "@src/constants/queryKeys";
import {
  creditWorkbenchService,
  workbenchPreview,
} from "@src/services/credit-workbench.service";
import type {
  DocumentProgressConnection,
  DocumentProgressSelection,
} from "@src/types/credit-workbench.types";
import { DocumentProgressSnapshot } from "@src/models/credit-workbench.model";
import { queryClient } from "@src/config/queryClient";

const { getDocumentProgress, getDocumentEventsUrl } = creditWorkbenchService();

const laterSnapshot = (
  current: DocumentProgressSnapshot | undefined,
  next: DocumentProgressSnapshot,
) => {
  if (!current) return next;
  const currentTime = Date.parse(current.updatedAt);
  const nextTime = Date.parse(next.updatedAt);
  if (
    Number.isFinite(currentTime) &&
    Number.isFinite(nextTime) &&
    nextTime < currentTime
  )
    return current;
  return next;
};

const invalidateProgress = ({
  documentId,
  snapshot,
}: {
  documentId: string;
  snapshot: DocumentProgressSnapshot;
}) => {
  void queryClient.invalidateQueries({
    queryKey: [QueryKey.WORKBENCH, QueryKey.POLICIES],
  });
  if (snapshot.stage === "METADATA_EXTRACTION")
    void queryClient.invalidateQueries({
      queryKey: [QueryKey.WORKBENCH, QueryKey.METADATA, documentId],
    });
  if (
    DOCUMENT_PROGRESS_TERMINAL_STATUSES.includes(
      snapshot.overallStatus as (typeof DOCUMENT_PROGRESS_TERMINAL_STATUSES)[number],
    )
  ) {
    void queryClient.invalidateQueries({
      queryKey: [QueryKey.WORKBENCH, QueryKey.POLICY_DETAILS],
    });
    void queryClient.invalidateQueries({
      queryKey: [QueryKey.WORKBENCH, QueryKey.EXTRACTION, documentId],
    });
    void queryClient.invalidateQueries({
      queryKey: [QueryKey.WORKBENCH, QueryKey.POLICY_EMBEDDINGS, documentId],
    });
  }
};

export const useDocumentProgress = ({
  documentId,
  enabled = true,
}: DocumentProgressSelection) => {
  const query = useQuery({
    ...getDocumentProgress({ documentId }),
    enabled: enabled && !workbenchPreview && Boolean(documentId),
  });
  const [live, setLive] = useState<{
    documentId: string;
    snapshot: DocumentProgressSnapshot;
  }>();
  const [connectionState, setConnectionState] = useState<{
    documentId: string;
    status: DocumentProgressConnection;
  }>();
  const opened = useRef(false);

  useEffect(() => {
    opened.current = false;
    if (!enabled || !documentId || workbenchPreview) return;
    let source: EventSource | undefined;
    let cancelled = false;
    const connect = async () => {
      let url: string;
      try {
        url = await getDocumentEventsUrl({ id: documentId });
      } catch {
        if (!cancelled) setConnectionState({ documentId, status: "offline" });
        return;
      }
      if (cancelled) return;
      source = new EventSource(url);
      source.onopen = () => {
        if (cancelled) return;
        setConnectionState({ documentId, status: "live" });
        if (opened.current)
          void queryClient.invalidateQueries({
            queryKey: [
              QueryKey.WORKBENCH,
              QueryKey.DOCUMENT_PROGRESS,
              documentId,
            ],
          });
        opened.current = true;
      };
      source.onerror = () => {
        if (!cancelled) setConnectionState({ documentId, status: "offline" });
      };
      const receive = (message: MessageEvent<string>) => {
        if (cancelled) return;
        try {
          const next = deserialize(
            DocumentProgressSnapshot,
            JSON.parse(message.data),
          );
          setLive((current) => ({
            documentId,
            snapshot: laterSnapshot(
              current?.documentId === documentId ? current.snapshot : undefined,
              next,
            ),
          }));
          invalidateProgress({ documentId, snapshot: next });
        } catch {
          /* malformed events are ignored; the status query remains authoritative */
        }
      };
      for (const event of DOCUMENT_PROGRESS_EVENTS)
        source.addEventListener(event, receive as EventListener);
    };
    void connect();

    return () => {
      cancelled = true;
      source?.close();
    };
  }, [documentId, enabled]);

  const liveSnapshot =
    live && documentId && live.documentId === documentId
      ? live.snapshot
      : undefined;
  const connection =
    connectionState && documentId && connectionState.documentId === documentId
      ? connectionState.status
      : documentId
        ? "connecting"
        : "offline";
  const snapshot =
    liveSnapshot && query.data
      ? laterSnapshot(query.data, liveSnapshot)
      : (liveSnapshot ?? query.data);

  return {
    snapshot,
    connection,
    loading: query.isPending && !snapshot,
    error: query.error,
    refresh: query.refetch,
  };
};
