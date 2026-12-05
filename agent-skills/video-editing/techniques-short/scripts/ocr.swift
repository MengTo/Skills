// ocr "name,name,..." IMAGE... : reads every picture's text with Vision and prints each banned name it finds (case ignored).
// check.sh compiles it once to .bin/ocr.
import Foundation; import Vision; import AppKit
let a = CommandLine.arguments; let names = a[1].lowercased().split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
var hits = 0
for p in a.dropFirst(2) {
  guard let im = NSImage(contentsOfFile: p)?.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
  let r = VNRecognizeTextRequest(); r.recognitionLevel = .accurate; r.usesLanguageCorrection = false
  try? VNImageRequestHandler(cgImage: im).perform([r])
  for o in r.results ?? [] { let t = o.topCandidates(1).first?.string.lowercased() ?? ""
    for n in names where t.contains(n) { print((p as NSString).lastPathComponent, n, "|", t); hits += 1 } }
}
print("scanned", a.count - 2, "pictures,", hits, "hits")
