import { describe, expect, test } from "bun:test";
import {
  initialShellReveal,
  outerShape,
  resolveShellReveal,
  retargetShellReveal,
  settleShellReveal,
} from "@/features/overlay-controls/reveal/shell-reveal";

const pill = { height: 50, width: 157 };
const panel = { height: 112, width: 584 };
const layer = {};
const nextLayer = {};

describe("shell reveal", () => {
  test("new content that needs a bigger shell waits until the shell holds it", () => {
    const listening = initialShellReveal({ key: "dictation", target: pill });
    const live = retargetShellReveal(listening, {
      key: "live",
      source: layer,
      target: panel,
    });

    expect(live.isReaching).toBe(true);
    expect(
      resolveShellReveal(live, { height: 112, width: 500 }).isReaching
    ).toBe(true);
    expect(
      resolveShellReveal(live, { height: 104, width: 574 }).isReaching
    ).toBe(false);
  });

  test("a key change measured a render later still waits for its shell", () => {
    const listening = retargetShellReveal(
      initialShellReveal({ key: "dictation", target: pill }),
      { key: "dictation", source: layer, target: pill }
    );
    const keyed = retargetShellReveal(listening, {
      key: "live",
      source: layer,
      target: pill,
    });
    const measured = retargetShellReveal(keyed, {
      key: "live",
      source: nextLayer,
      target: panel,
    });

    expect(keyed.isReaching).toBe(false);
    expect(measured.isReaching).toBe(true);
  });

  test("the same content growing in place never hides", () => {
    const pending = retargetShellReveal(
      initialShellReveal({ key: "dictation", target: null }),
      { key: "dictation", source: layer, target: pill }
    );
    const listening = retargetShellReveal(pending, {
      key: "dictation",
      source: layer,
      target: { height: 50, width: 177 },
    });

    expect(listening.isReaching).toBe(false);
  });

  test("new content that fits the shell shows at once", () => {
    const live = initialShellReveal({ key: "live", target: panel });
    const pasted = retargetShellReveal(live, {
      key: "tool",
      source: layer,
      target: { height: 44, width: 230 },
    });

    expect(pasted.isReaching).toBe(false);
  });

  test("a grow within the slack shows at once", () => {
    const status = initialShellReveal({ key: "status", target: pill });
    const notice = retargetShellReveal(status, {
      key: "notice",
      source: layer,
      target: { height: 50, width: 168 },
    });

    expect(notice.isReaching).toBe(false);
  });

  test("an unmeasured target keeps the last one as the reference", () => {
    const entry = initialShellReveal({
      key: "dictation",
      target: { height: 6, width: 104 },
    });
    const unmeasured = retargetShellReveal(entry, {
      key: "dictation",
      source: null,
      target: null,
    });
    const measured = retargetShellReveal(unmeasured, {
      key: "dictation",
      source: layer,
      target: pill,
    });

    expect(unmeasured.target).toEqual({ height: 6, width: 104 });
    expect(measured.isReaching).toBe(true);
  });

  test("a settled shell always reveals", () => {
    const reaching = retargetShellReveal(
      initialShellReveal({ key: "compact", target: { height: 8, width: 72 } }),
      { key: "actions", source: null, target: { height: 44, width: 236 } }
    );

    expect(reaching.isReaching).toBe(true);
    expect(settleShellReveal(reaching).isReaching).toBe(false);
  });

  test("an unchanged target returns the same state", () => {
    const reveal = initialShellReveal({ key: "live", target: panel });
    expect(
      retargetShellReveal(reveal, { key: "live", source: null, target: panel })
    ).toBe(reveal);
    expect(resolveShellReveal(reveal, panel)).toBe(reveal);
  });
});

describe("outer shape", () => {
  const round = {
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  };
  const band = {
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  };

  test("outgoing content keeps its bigger shell and corners", () => {
    expect(
      outerShape(
        { corners: round, size: panel },
        { corners: band, size: { height: 44, width: 230 } }
      )
    ).toEqual({ corners: round, size: panel });
  });

  test("bigger incoming content takes over", () => {
    const incoming = { corners: round, size: panel };
    expect(outerShape({ corners: band, size: pill }, incoming)).toBe(incoming);
  });

  test("each side keeps the larger extent", () => {
    expect(
      outerShape(
        { corners: band, size: { height: 60, width: 200 } },
        { corners: round, size: { height: 40, width: 300 } }
      )
    ).toEqual({ corners: band, size: { height: 60, width: 300 } });
  });

  test("nothing held leaves the incoming shape", () => {
    const incoming = { corners: band, size: pill };
    expect(outerShape(null, incoming)).toBe(incoming);
    expect(outerShape(incoming, null)).toBe(incoming);
  });
});

describe("shell reveal stability", () => {
  test("an unmeasured target with nothing new returns the same state", () => {
    const reveal = initialShellReveal({ key: "live", target: panel });
    expect(
      retargetShellReveal(reveal, { key: "live", source: null, target: null })
    ).toBe(reveal);
  });
});
