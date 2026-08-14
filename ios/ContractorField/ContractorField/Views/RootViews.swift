import SwiftUI
import RoomPlan

struct RootView: View {
    @EnvironmentObject var session: AppSession

    var body: some View {
        Group {
            if session.isSignedIn {
                JobListView()
            } else {
                SignInView()
            }
        }
    }
}

struct SignInView: View {
    @EnvironmentObject var session: AppSession
    @State private var supabaseURL = ""
    @State private var anonKey = ""
    @State private var apiBase = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("Account") {
                    TextField("Email", text: $session.email)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.emailAddress)
                    SecureField("Password", text: $session.password)
                }
                Section("Backend") {
                    TextField("API base (Vercel URL)", text: $apiBase)
                        .textInputAutocapitalization(.never)
                    TextField("Supabase URL", text: $supabaseURL)
                        .textInputAutocapitalization(.never)
                    SecureField("Supabase anon key", text: $anonKey)
                }
                if let msg = session.statusMessage {
                    Text(msg).font(.footnote).foregroundStyle(.secondary)
                }
                Button {
                    session.saveBaseURL(apiBase)
                    session.setSupabase(url: supabaseURL, anon: anonKey)
                    Task { await session.signIn() }
                } label: {
                    if session.isBusy {
                        ProgressView()
                    } else {
                        Text("Sign In")
                            .frame(maxWidth: .infinity)
                    }
                }
                .disabled(session.isBusy)
            }
            .navigationTitle("Contractor Field")
            .onAppear {
                apiBase = session.apiBaseURL.absoluteString
                supabaseURL = session.supabaseURL()
                anonKey = session.supabaseAnon()
            }
        }
    }
}

struct JobListView: View {
    @EnvironmentObject var session: AppSession
    @State private var projects: [FieldProject] = []
    @State private var error: String?
    @State private var showNew = false
    @State private var newName = ""
    @State private var newClient = ""

    var body: some View {
        NavigationStack {
            List {
                if let error {
                    Text(error).foregroundStyle(.red)
                }
                ForEach(projects) { p in
                    NavigationLink(value: p) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(p.name).font(.headline)
                            Text("\(p.roomCount) rooms · \(p.totalFloorSf, specifier: "%.0f") SF")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
            }
            .navigationTitle("Jobs")
            .navigationDestination(for: FieldProject.self) { JobDetailView(project: $0) }
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Sign out") { session.signOut() }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showNew = true
                    } label: {
                        Image(systemName: "plus")
                    }
                }
            }
            .refreshable { await load() }
            .task { await load() }
            .alert("New job", isPresented: $showNew) {
                TextField("Job name", text: $newName)
                TextField("Client", text: $newClient)
                Button("Create") {
                    Task {
                        do {
                            _ = try await FieldAPI(session: session).createProject(
                                name: newName,
                                clientName: newClient.isEmpty ? nil : newClient
                            )
                            newName = ""
                            newClient = ""
                            await load()
                        } catch {
                            self.error = error.localizedDescription
                        }
                    }
                }
                Button("Cancel", role: .cancel) {}
            }
        }
    }

    func load() async {
        do {
            projects = try await FieldAPI(session: session).listProjects()
            error = nil
        } catch {
            self.error = error.localizedDescription
        }
    }
}

struct JobDetailView: View {
    @EnvironmentObject var session: AppSession
    let project: FieldProject
    @State private var draft: CapturedRoomDraft?
    @State private var showScanner = false
    @State private var bid: RoughBidDTO?
    @State private var message: String?
    @State private var showPrint = false

    var body: some View {
        List {
            Section {
                Button {
                    showScanner = true
                } label: {
                    Label("Scan room", systemImage: "lidar.rotating")
                        .font(.title3.weight(.semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                }
                .listRowBackground(Color.accentColor.opacity(0.15))
            }

            if let bid {
                Section("Building totals") {
                    LabeledContent("Floor SF", value: String(format: "%.0f", bid.totals.flooringSf))
                    LabeledContent("Wall paint SF", value: String(format: "%.0f", bid.totals.wallPaintSf))
                    LabeledContent("Rough bid", value: String(format: "$%.0f", bid.totals.grand))
                    LabeledContent("Crew hours", value: String(format: "%.1f", bid.totals.hours))
                }
                Section("Estimate lines") {
                    ForEach(bid.lines.filter { $0.kind != "labor_hours" }) { line in
                        HStack {
                            VStack(alignment: .leading) {
                                Text(line.label)
                                Text("\(line.quantity, specifier: "%.1f") \(line.unit)")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                            Text("$\(line.total, specifier: "%.0f")")
                        }
                    }
                }
            }

            if let message {
                Text(message).font(.footnote).foregroundStyle(.secondary)
            }
        }
        .navigationTitle(project.name)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Refresh bid") { Task { await loadBid() } }
            }
            ToolbarItem(placement: .bottomBar) {
                Button("Print / Share") { showPrint = true }
                    .disabled(bid == nil)
            }
        }
        .task { await loadBid() }
        .fullScreenCover(isPresented: $showScanner) {
            RoomScanContainer { captured in
                draft = RoomPlanMapper.draft(from: captured, defaultName: "Room \(Int.random(in: 100...999))")
                showScanner = false
            } onCancel: {
                showScanner = false
            }
        }
        .sheet(item: $draft) { d in
            RoomReviewView(draft: d, projectId: project.id) {
                draft = nil
                Task { await loadBid() }
            }
        }
        .sheet(isPresented: $showPrint) {
            if let bid {
                PrintShareView(projectName: project.name, bid: bid)
            }
        }
    }

    func loadBid() async {
        do {
            bid = try await FieldAPI(session: session).estimate(projectId: project.id)
            message = nil
        } catch {
            message = error.localizedDescription
        }
    }
}
