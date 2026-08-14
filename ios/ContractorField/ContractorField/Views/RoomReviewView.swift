import SwiftUI

struct RoomReviewView: View {
    @EnvironmentObject var session: AppSession
    @State var draft: CapturedRoomDraft
    let projectId: String
    var onSaved: () -> Void

    @State private var saving = false
    @State private var error: String?

    var body: some View {
        NavigationStack {
            Form {
                Section("Room") {
                    TextField("Name", text: $draft.name)
                    TextField("Floor / level", text: $draft.floorLabel)
                    Stepper("Multiply × \(draft.quantityMultiplier) (hotel type)", value: $draft.quantityMultiplier, in: 1...200)
                }
                Section("Dimensions") {
                    HStack {
                        Text("Floor SF")
                        Spacer()
                        TextField("", value: $draft.areaSf, format: .number)
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                    }
                    HStack {
                        Text("Ceiling ft")
                        Spacer()
                        TextField("", value: $draft.ceilingHeightFt, format: .number)
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                    }
                }
                Section("Walls") {
                    ForEach(Array(draft.walls.enumerated()), id: \.offset) { i, wall in
                        HStack {
                            Text(wall.label ?? "Wall \(i + 1)")
                            Spacer()
                            TextField(
                                "ft",
                                value: Binding(
                                    get: { draft.walls[i].lengthFt },
                                    set: { draft.walls[i].lengthFt = $0 }
                                ),
                                format: .number
                            )
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                            Text("ft").foregroundStyle(.secondary)
                        }
                    }
                }
                Section("Openings") {
                    if draft.openings.isEmpty {
                        Text("None detected").foregroundStyle(.secondary)
                    } else {
                        ForEach(Array(draft.openings.enumerated()), id: \.offset) { _, o in
                            Text("\(o.type.capitalized) · \(o.width ?? 0, specifier: "%.2f")' × \(o.height ?? 0, specifier: "%.2f")'")
                        }
                    }
                }
                if let error {
                    Text(error).foregroundStyle(.red)
                }
            }
            .navigationTitle("Looks good?")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Discard") { onSaved() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(saving ? "Saving…" : "Save to job") {
                        Task { await save() }
                    }
                    .disabled(saving)
                }
            }
        }
    }

    func save() async {
        saving = true
        error = nil
        defer { saving = false }
        let payload = FieldRoomPayload(
            projectId: projectId,
            roomId: nil,
            name: draft.name,
            floor: draft.floorLabel.isEmpty ? nil : draft.floorLabel,
            roomTypeKey: draft.quantityMultiplier > 1 ? draft.name : nil,
            quantityMultiplier: draft.quantityMultiplier,
            ceilingHeightFt: draft.ceilingHeightFt,
            grossAreaSqft: draft.areaSf,
            walls: draft.walls,
            openings: draft.openings,
            notes: nil,
            confirmed: true,
            scanPayload: ["source": "RoomPlan"]
        )
        do {
            try await FieldAPI(session: session).saveRoom(payload)
            onSaved()
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct PrintShareView: View {
    let projectName: String
    let bid: RoughBidDTO

    var body: some View {
        NavigationStack {
            let report = renderText()
            ScrollView {
                Text(report)
                    .font(.system(.body, design: .monospaced))
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding()
            }
            .navigationTitle("Share / Print")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    ShareLink(item: report) {
                        Label("Share", systemImage: "square.and.arrow.up")
                    }
                }
            }
        }
    }

    func renderText() -> String {
        var lines: [String] = []
        lines.append("CONTRACTOR FIELD — BID PACKET")
        lines.append(projectName)
        lines.append(String(repeating: "-", count: 40))
        lines.append(String(format: "Floor SF: %.0f", bid.totals.flooringSf))
        lines.append(String(format: "Wall paint SF: %.0f", bid.totals.wallPaintSf))
        lines.append(String(format: "Ceiling paint SF: %.0f", bid.totals.ceilingPaintSf))
        lines.append(String(format: "Rough bid: $%.2f", bid.totals.grand))
        lines.append(String(format: "Crew hours: %.1f", bid.totals.hours))
        lines.append("")
        for line in bid.lines where line.kind != "labor_hours" {
            lines.append(String(format: "%@  %.1f %@  $%.2f", line.label, line.quantity, line.unit, line.total))
        }
        lines.append("")
        lines.append("Print room maps from the office web app: Projects → Print packet")
        return lines.joined(separator: "\n")
    }
}
