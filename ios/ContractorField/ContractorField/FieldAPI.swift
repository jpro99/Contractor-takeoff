import Foundation

struct FieldProject: Identifiable, Codable, Hashable {
    let id: String
    let name: String
    let clientName: String?
    let jobNumber: String?
    let roomCount: Int
    let totalFloorSf: Double
}

struct FieldOpening: Codable, Hashable {
    var type: String
    var width: Double?
    var height: Double?
    var count: Int
    var label: String?
}

struct FieldWall: Codable, Hashable, Identifiable {
    var id: String?
    var lengthFt: Double
    var label: String?
}

struct FieldRoomPayload: Codable {
    var projectId: String
    var roomId: String?
    var name: String
    var floor: String?
    var roomTypeKey: String?
    var quantityMultiplier: Int
    var ceilingHeightFt: Double
    var grossAreaSqft: Double
    var walls: [FieldWall]
    var openings: [FieldOpening]
    var notes: String?
    var confirmed: Bool
    var scanPayload: [String: String]?
}

struct RoughBidDTO: Codable {
    struct Totals: Codable {
        let flooringSf: Double
        let wallPaintSf: Double
        let ceilingPaintSf: Double
        let wallLinearFt: Double
        let doorCount: Double
        let material: Double
        let labor: Double
        let hours: Double
        let grand: Double
    }
    struct Line: Codable, Identifiable {
        var id: String { label + String(total) }
        let kind: String
        let label: String
        let quantity: Double
        let unit: String
        let unitCost: Double
        let total: Double
    }
    let totals: Totals
    let lines: [Line]
}

@MainActor
final class FieldAPI {
    let session: AppSession

    init(session: AppSession) {
        self.session = session
    }

    private func authorized(_ path: String, method: String = "GET", body: Data? = nil) async throws -> Data {
        guard let token = session.accessToken else { throw URLError(.userAuthenticationRequired) }
        let base = session.apiBaseURL.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: "\(base)\(path)") else { throw URLError(.badURL) }
        var req = URLRequest(url: url)
        req.httpMethod = method
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = body
        let (data, resp) = try await URLSession.shared.data(for: req)
        guard let http = resp as? HTTPURLResponse else { throw URLError(.badServerResponse) }
        guard (200..<300).contains(http.statusCode) else {
            let msg = String(data: data, encoding: .utf8) ?? "HTTP \(http.statusCode)"
            throw NSError(domain: "FieldAPI", code: http.statusCode, userInfo: [NSLocalizedDescriptionKey: msg])
        }
        return data
    }

    func listProjects() async throws -> [FieldProject] {
        let data = try await authorized("/api/field/projects")
        struct Wrap: Codable { let projects: [FieldProject] }
        return try JSONDecoder().decode(Wrap.self, from: data).projects
    }

    func createProject(name: String, clientName: String?) async throws -> String {
        struct Body: Codable { let name: String; let clientName: String? }
        let data = try await authorized(
            "/api/field/projects",
            method: "POST",
            body: try JSONEncoder().encode(Body(name: name, clientName: clientName))
        )
        struct Wrap: Codable { let id: String }
        return try JSONDecoder().decode(Wrap.self, from: data).id
    }

    func saveRoom(_ payload: FieldRoomPayload) async throws {
        let enc = JSONEncoder()
        _ = try await authorized("/api/field/rooms", method: "POST", body: try enc.encode(payload))
    }

    func estimate(projectId: String) async throws -> RoughBidDTO {
        let data = try await authorized("/api/field/estimate?projectId=\(projectId)")
        struct Wrap: Codable { let bid: RoughBidDTO }
        return try JSONDecoder().decode(Wrap.self, from: data).bid
    }
}
