import { afterEach, describe, expect, it, vi } from "vitest";
import { playScore } from "./score";

afterEach(() => vi.unstubAllGlobals());

function player() {
  const start = vi.fn();
  const gain = { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() };
  const context = {
    currentTime: 0,
    createGain: () => ({ gain, connect: vi.fn() }),
    createBufferSource: () => ({ start, connect: vi.fn() }),
    decodeAudioData: vi.fn().mockResolvedValue({}),
  } as unknown as AudioContext;
  return { context, start, output: {} as AudioNode };
}

describe("on-demand score", () => {
  it("requests only the active scene and starts its loop", async () => {
    const { context, output, start } = player();
    const request = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2])));
    vi.stubGlobal("fetch", request);
    playScore(context, output, 0);
    await vi.waitFor(() => expect(start).toHaveBeenCalledOnce());
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][0]).toMatch(/depot\.mp3$/);
    expect(context.decodeAudioData).toHaveBeenCalledOnce();
  });

  it("cancels a pending cue and never plays a late decode after a scene change", async () => {
    const { context, output, start } = player();
    const request = vi.fn().mockResolvedValue(new Response(new Uint8Array([3])));
    vi.stubGlobal("fetch", request);
    let finish!: (value: AudioBuffer) => void;
    const pending = new Promise<AudioBuffer>((resolve) => {
      finish = resolve;
    });
    vi.mocked(context.decodeAudioData).mockReturnValue(pending);
    const stop = playScore(context, output, 1);
    await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalledOnce());
    stop();
    expect(request.mock.calls[0][1].signal.aborted).toBe(true);
    finish({} as AudioBuffer);
    await pending;
    await Promise.resolve();
    expect(start).not.toHaveBeenCalled();
  });
});
