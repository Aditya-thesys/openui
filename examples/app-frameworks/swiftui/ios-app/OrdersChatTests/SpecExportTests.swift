import OpenUI
import XCTest
@testable import OrdersChat

/// Writes the library's spec to ../backend/openui-spec.json, where the backend builds its prompt
/// from it. Run it again after you change a component or tool.
final class SpecExportTests: XCTestCase {
    @MainActor func testExportSpec() throws {
        let url = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("../backend/openui-spec.json")
        try OpenUI.exportSpec(AppLibrary.library, to: url)
    }
}
