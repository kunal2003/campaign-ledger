import Foundation
import PDFKit

guard CommandLine.arguments.count == 2,
      let pdf = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1])),
      !pdf.isLocked, pdf.pageCount <= 60 else { exit(2) }
for index in 0..<pdf.pageCount {
    if let text = pdf.page(at: index)?.string, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
        print("[Page \(index+1)]\n\(text)")
    }
}
