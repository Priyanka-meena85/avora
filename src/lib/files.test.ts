import { describe, expect, it } from "vitest";
import { detectFileType, safeFilename } from "./files";

const bytes = (...n: number[]) => new Uint8Array(n);

describe("file type detection", () => {
  it("recognises PDF, JPEG and PNG by magic bytes", () => {
    expect(detectFileType(bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31))?.mime).toBe("application/pdf");
    expect(detectFileType(bytes(0xff, 0xd8, 0xff, 0xe0))?.mime).toBe("image/jpeg");
    expect(detectFileType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.mime).toBe("image/png");
  });
  it("rejects everything else, whatever it is called", () => {
    expect(detectFileType(new TextEncoder().encode("<html><script>alert(1)</script>"))).toBeNull();
    expect(detectFileType(new TextEncoder().encode("MZ\x90\x00"))).toBeNull();
    expect(detectFileType(bytes())).toBeNull();
  });
});

describe("safeFilename", () => {
  it("strips paths, odd characters and swaps the extension", () => {
    expect(safeFilename("..\\..\\evil/passport.exe", "pdf")).toBe("passport.pdf");
    expect(safeFilename('a"b\r\nc.png', "png")).toBe("abc.png");
    expect(safeFilename("", "jpg")).toBe("document.jpg");
  });
});
