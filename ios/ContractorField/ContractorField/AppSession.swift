import Foundation
import Combine

@MainActor
final class AppSession: ObservableObject {
    @Published var accessToken: String?
    @Published var apiBaseURL: URL
    @Published var email: String = ""
    @Published var password: String = ""
    @Published var statusMessage: String?
    @Published var isBusy = false

    private let defaults = UserDefaults.standard

    init() {
        let saved = defaults.string(forKey: "apiBaseURL") ?? "https://contractor-takeoff-9gn6.vercel.app"
        self.apiBaseURL = URL(string: saved) ?? URL(string: "https://contractor-takeoff-9gn6.vercel.app")!
        self.accessToken = defaults.string(forKey: "accessToken")
        self.email = defaults.string(forKey: "email") ?? ""
    }

    var isSignedIn: Bool { accessToken != nil && !(accessToken?.isEmpty ?? true) }

    func saveBaseURL(_ raw: String) {
        if let url = URL(string: raw.trimmingCharacters(in: .whitespacesAndNewlines)) {
            apiBaseURL = url
            defaults.set(raw, forKey: "apiBaseURL")
        }
    }

    func signIn() async {
        isBusy = true
        statusMessage = nil
        defer { isBusy = false }
        do {
            let supabaseURL = defaults.string(forKey: "supabaseURL") ?? ""
            let anonKey = defaults.string(forKey: "supabaseAnonKey") ?? ""
            guard let authURL = URL(string: "\(supabaseURL)/auth/v1/token?grant_type=password"),
                  !supabaseURL.isEmpty, !anonKey.isEmpty else {
                statusMessage = "Set Supabase URL + anon key in Settings first."
                return
            }
            var req = URLRequest(url: authURL)
            req.httpMethod = "POST"
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.setValue(anonKey, forHTTPHeaderField: "apikey")
            req.httpBody = try JSONEncoder().encode(["email": email, "password": password])
            let (data, resp) = try await URLSession.shared.data(for: req)
            guard let http = resp as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
                statusMessage = "Sign-in failed. Check email/password."
                return
            }
            let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
            guard let token = json?["access_token"] as? String else {
                statusMessage = "No access token returned."
                return
            }
            accessToken = token
            defaults.set(token, forKey: "accessToken")
            defaults.set(email, forKey: "email")
            statusMessage = "Signed in"
        } catch {
            statusMessage = error.localizedDescription
        }
    }

    func signOut() {
        accessToken = nil
        defaults.removeObject(forKey: "accessToken")
    }

    func setSupabase(url: String, anon: String) {
        defaults.set(url, forKey: "supabaseURL")
        defaults.set(anon, forKey: "supabaseAnonKey")
    }

    func supabaseURL() -> String { defaults.string(forKey: "supabaseURL") ?? "" }
    func supabaseAnon() -> String { defaults.string(forKey: "supabaseAnonKey") ?? "" }
}
