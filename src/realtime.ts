import { b64ToPcm, pcmToB64 } from "./audio";

export type RtHandlers = {
  onAudio(pcm: Int16Array): void;
  onAssistantText(delta: string): void;
  onUserText(text: string): void;
  onSpeechStart(): void;
  onResponseStart(): void;
  onResponseDone(): void;
  onError(msg: string): void;
  onClose(): void;
};

type Cfg = { instructions: string; voice: string; model?: string };

// Errors that are expected with push-to-talk (VAD may already have committed, nothing to cancel).
const BENIGN = /commit|empty|cancel|no active response|not active/i;

/** Browser-side Inworld Realtime session (OpenAI-Realtime-compatible protocol). */
export class Realtime {
  private ws!: WebSocket;
  private responding = false;

  static connect(token: string, cfg: Cfg, h: RtHandlers): Promise<Realtime> {
    return new Promise((resolve, reject) => {
      const rt = new Realtime();
      const ws = new WebSocket(
        `wss://api.inworld.ai/api/v1/realtime/session?key=${crypto.randomUUID()}&protocol=realtime`,
        [`bearer_${token}`],
      );
      rt.ws = ws;
      let settled = false;
      const settle = (fn: () => void) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          fn();
        }
      };
      const timeout = setTimeout(() => settle(() => reject(new Error("Voice connection timed out"))), 10000);

      ws.onerror = () => settle(() => reject(new Error("Couldn't reach the voice service")));
      ws.onclose = () => {
        settle(() => reject(new Error("Voice connection closed")));
        h.onClose();
      };
      ws.onmessage = (m) => {
        const e = JSON.parse(m.data as string);
        switch (e.type) {
          case "session.created":
            rt.send({
              type: "session.update",
              session: {
                type: "realtime",
                ...(cfg.model && { model: cfg.model }),
                instructions: cfg.instructions,
                output_modalities: ["audio", "text"],
                audio: {
                  input: {
                    format: { type: "audio/pcm", rate: 24000 },
                    transcription: { model: "inworld/inworld-stt-1" },
                    // Push-to-talk: we decide when to respond, VAD only commits audio.
                    turn_detection: {
                      type: "semantic_vad",
                      eagerness: "high",
                      create_response: false,
                      interrupt_response: true,
                    },
                  },
                  output: {
                    format: { type: "audio/pcm", rate: 24000 },
                    voice: cfg.voice,
                    model: "inworld-tts-2-flash",
                    speed: 1.0,
                  },
                },
              },
            });
            // ponytail: session.updated may not be emitted; don't wait forever.
            setTimeout(() => settle(() => resolve(rt)), 1500);
            break;
          case "session.updated":
            settle(() => resolve(rt));
            break;
          case "response.created":
            rt.responding = true;
            h.onResponseStart();
            break;
          case "response.done":
            rt.responding = false;
            h.onResponseDone();
            break;
          case "response.output_audio.delta":
          case "response.audio.delta":
            if (e.delta) h.onAudio(b64ToPcm(e.delta));
            break;
          case "response.output_audio_transcript.delta":
          case "response.audio_transcript.delta":
            if (e.delta) h.onAssistantText(e.delta);
            break;
          case "conversation.item.input_audio_transcription.completed":
            if (e.transcript?.trim()) h.onUserText(e.transcript.trim());
            break;
          case "input_audio_buffer.speech_started":
            h.onSpeechStart();
            break;
          case "error": {
            const msg: string = e.error?.message ?? e.message ?? "Voice error";
            if (!BENIGN.test(`${e.error?.code ?? ""} ${msg}`)) h.onError(msg);
            break;
          }
        }
      };
    });
  }

  private send(o: unknown) {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(o));
  }

  appendAudio(pcm: Int16Array) {
    this.send({ type: "input_audio_buffer.append", audio: pcmToB64(pcm) });
  }

  clearAudio() {
    this.send({ type: "input_audio_buffer.clear" });
  }

  commitAndRespond() {
    this.send({ type: "input_audio_buffer.commit" });
    this.send({ type: "response.create" });
  }

  sendText(text: string) {
    this.send({
      type: "conversation.item.create",
      item: { type: "message", role: "user", content: [{ type: "input_text", text }] },
    });
    this.send({ type: "response.create" });
  }

  /** Barge-in: stop the suspect mid-sentence. */
  cancel() {
    if (this.responding) this.send({ type: "response.cancel" });
  }

  close() {
    this.ws.onclose = null;
    this.ws.close();
  }
}
