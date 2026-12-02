import { describe, it, expect, vi, beforeEach } from "vitest";
import { kernelSupportsRootlessOverlayfs, SemVer } from "./utils";

vi.mock("@actions/core", () => ({
    info: vi.fn(),
    debug: vi.fn(),
    warning: vi.fn(),
    getInput: vi.fn(),
}));

const osMock = vi.hoisted(() => ({
    homedir: vi.fn(() => "/home/runner"),
    release: vi.fn(() => "6.5.0-44-generic"),
}));

vi.mock("os", async (importOriginal) => {
    const actual = await importOriginal<typeof import("os")>();
    return { ...actual, ...osMock };
});

beforeEach(() => {
    vi.clearAllMocks();
});

describe("kernelSupportsRootlessOverlayfs", () => {
    it("returns true for kernel 5.11+", () => {
        osMock.release.mockReturnValue("5.11.0-generic");
        expect(kernelSupportsRootlessOverlayfs()).toBe(true);
    });

    it("returns true for kernel 5.15", () => {
        osMock.release.mockReturnValue("5.15.0-1022-aws");
        expect(kernelSupportsRootlessOverlayfs()).toBe(true);
    });

    it("returns true for kernel 6.x", () => {
        osMock.release.mockReturnValue("6.5.0-44-generic");
        expect(kernelSupportsRootlessOverlayfs()).toBe(true);
    });

    it("returns false for kernel 5.10", () => {
        osMock.release.mockReturnValue("5.10.0-generic");
        expect(kernelSupportsRootlessOverlayfs()).toBe(false);
    });

    it("returns false for kernel 4.x", () => {
        osMock.release.mockReturnValue("4.15.0-213-generic");
        expect(kernelSupportsRootlessOverlayfs()).toBe(false);
    });

    it("returns false for unparseable release string", () => {
        osMock.release.mockReturnValue("unknown");
        expect(kernelSupportsRootlessOverlayfs()).toBe(false);
    });
});

describe("SemVer.parse", () => {
    it("parses the buildah version", () => {
        const output = `
            Version:         1.46.1
            Go Version:      go1.27.3
            Image Spec:      1.1.1
            image Version:   5.42.1
        `;

        expect(SemVer.parse(output)).toStrictEqual(new SemVer(1, 46, 1));
    });

    it("parses the podman client version", () => {
        const output = `
            Client:        Podman Engine
            Version:       6.2.0
            API Version:   6.2.0
        `;

        expect(SemVer.parse(output)).toStrictEqual(new SemVer(6, 2, 0));
    });

    it("returns null when there is no version line", () => {
        const output = `
            Client Version:1.32.2
            Server Version:1.36.5
        `;

        expect(SemVer.parse(output)).toBeNull();
    });
});

describe("SemVer.isAtLeast", () => {
    it("compares major, minor and patch components", () => {
        expect(new SemVer(1, 35, 0).isAtLeast(new SemVer(1, 35, 0))).toBe(true);
        expect(new SemVer(1, 35, 1).isAtLeast(new SemVer(1, 35, 0))).toBe(true);
        expect(new SemVer(1, 36, 0).isAtLeast(new SemVer(1, 35, 0))).toBe(true);
        expect(new SemVer(2, 0, 0).isAtLeast(new SemVer(1, 35, 0))).toBe(true);
        expect(new SemVer(1, 34, 9).isAtLeast(new SemVer(1, 35, 0))).toBe(false);
        expect(new SemVer(1, 35, 0).isAtLeast(new SemVer(2, 0, 0))).toBe(false);
    });
});
