import SwiftUI
import RoomPlan

enum RoomPlanMapper {
    static func draft(from captured: CapturedRoom, defaultName: String) -> CapturedRoomDraft {
        var walls: [FieldWall] = []
        for (i, wall) in captured.walls.enumerated() {
            let lengthM = Double(wall.dimensions.x)
            walls.append(
                FieldWall(id: UUID().uuidString, lengthFt: metersToFeet(lengthM), label: "Wall \(i + 1)")
            )
        }

        var openings: [FieldOpening] = []
        for door in captured.doors {
            openings.append(
                FieldOpening(
                    type: "door",
                    width: metersToFeet(Double(door.dimensions.x)),
                    height: metersToFeet(Double(door.dimensions.y)),
                    count: 1,
                    label: nil
                )
            )
        }
        for window in captured.windows {
            openings.append(
                FieldOpening(
                    type: "window",
                    width: metersToFeet(Double(window.dimensions.x)),
                    height: metersToFeet(Double(window.dimensions.y)),
                    count: 1,
                    label: nil
                )
            )
        }
        for opening in captured.openings {
            openings.append(
                FieldOpening(
                    type: "opening",
                    width: metersToFeet(Double(opening.dimensions.x)),
                    height: metersToFeet(Double(opening.dimensions.y)),
                    count: 1,
                    label: nil
                )
            )
        }

        let floorSf: Double
        if let floor = captured.floors.first {
            floorSf = metersToFeet(Double(floor.dimensions.x)) * metersToFeet(Double(floor.dimensions.z))
        } else {
            floorSf = estimateFloorAreaSf(walls: walls)
        }

        let ceilingFt: Double
        if let wall = captured.walls.first {
            ceilingFt = metersToFeet(Double(wall.dimensions.y))
        } else {
            ceilingFt = 8
        }

        return CapturedRoomDraft(
            name: defaultName,
            areaSf: (floorSf * 100).rounded() / 100,
            ceilingHeightFt: (ceilingFt * 100).rounded() / 100,
            walls: walls,
            openings: openings
        )
    }

    static func metersToFeet(_ m: Double) -> Double {
        ((m * 3.280839895) * 100).rounded() / 100
    }

    static func estimateFloorAreaSf(walls: [FieldWall]) -> Double {
        let peri = walls.reduce(0.0) { $0 + $1.lengthFt }
        guard peri > 0 else { return 0 }
        if walls.count >= 4 {
            return ((walls[0].lengthFt * walls[1].lengthFt) * 100).rounded() / 100
        }
        let side = peri / 4
        return ((side * side) * 100).rounded() / 100
    }
}

struct CapturedRoomDraft: Identifiable {
    let id = UUID()
    var name: String
    var areaSf: Double
    var ceilingHeightFt: Double
    var walls: [FieldWall]
    var openings: [FieldOpening]
    var quantityMultiplier: Int = 1
    var floorLabel: String = ""
}
