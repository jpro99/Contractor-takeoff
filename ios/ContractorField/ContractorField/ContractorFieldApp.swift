// ContractorFieldApp.swift
import SwiftUI

@main
struct ContractorFieldApp: App {
    @StateObject private var session = AppSession()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(session)
        }
    }
}
