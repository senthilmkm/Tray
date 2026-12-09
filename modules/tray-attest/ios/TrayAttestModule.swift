import CryptoKit
import DeviceCheck
import ExpoModulesCore
import Foundation

actor AttestStore {
  static let shared = AttestStore()

  func proof(_ requestId: String) async -> [String: String]? {
    guard !requestId.isEmpty, DCAppAttestService.shared.isSupported else { return nil }
    if let saved = UserDefaults.standard.string(forKey: "tray.attest.keyId"), !saved.isEmpty {
      if let ready = await signed(saved, requestId) { return ready }
      clear()
    }
    guard let created = await generateKey() else { return nil }
    UserDefaults.standard.set(created, forKey: "tray.attest.keyId")
    return await signed(created, requestId)
  }

  private func clear() {
    let defaults = UserDefaults.standard
    defaults.removeObject(forKey: "tray.attest.keyId")
    defaults.removeObject(forKey: "tray.attest.object")
    defaults.removeObject(forKey: "tray.attest.challenge")
  }

  private func signed(_ keyId: String, _ requestId: String) async -> [String: String]? {
    guard let enrolled = await enrollment(keyId) else { return nil }
    let hash = Data(SHA256.hash(data: Data(requestId.utf8)))
    guard let assertion = await assertion(keyId, hash) else { return nil }
    return [
      "assertion": assertion.base64EncodedString(),
      "keyId": keyId,
      "attestation": enrolled.attestation,
      "challenge": enrolled.challenge,
      "device": await deviceToken()
    ]
  }

  private func enrollment(_ keyId: String) async -> (attestation: String, challenge: String)? {
    let defaults = UserDefaults.standard
    if let attestation = defaults.string(forKey: "tray.attest.object"),
       let challenge = defaults.string(forKey: "tray.attest.challenge"),
       !attestation.isEmpty, !challenge.isEmpty {
      return (attestation, challenge)
    }
    let challenge = UUID().uuidString
    let hash = Data(SHA256.hash(data: Data(challenge.utf8)))
    guard let attestation = await attest(keyId, hash) else { return nil }
    let encoded = attestation.base64EncodedString()
    defaults.set(encoded, forKey: "tray.attest.object")
    defaults.set(challenge, forKey: "tray.attest.challenge")
    return (encoded, challenge)
  }

  private func generateKey() async -> String? {
    await withCheckedContinuation { continuation in
      DCAppAttestService.shared.generateKey { keyId, error in
        if let keyId, error == nil {
          continuation.resume(returning: keyId)
        } else {
          continuation.resume(returning: nil)
        }
      }
    }
  }

  private func attest(_ keyId: String, _ hash: Data) async -> Data? {
    await withCheckedContinuation { continuation in
      DCAppAttestService.shared.attestKey(keyId, clientDataHash: hash) { data, error in
        if let data, error == nil {
          continuation.resume(returning: data)
        } else {
          continuation.resume(returning: nil)
        }
      }
    }
  }

  private func assertion(_ keyId: String, _ hash: Data) async -> Data? {
    await withCheckedContinuation { continuation in
      DCAppAttestService.shared.generateAssertion(keyId, clientDataHash: hash) { data, error in
        if let data, error == nil {
          continuation.resume(returning: data)
        } else {
          continuation.resume(returning: nil)
        }
      }
    }
  }

  private func deviceToken() async -> String {
    guard DCDevice.current.isSupported else { return "" }
    return await withCheckedContinuation { continuation in
      DCDevice.current.generateToken { data, error in
        if let data, error == nil {
          continuation.resume(returning: data.base64EncodedString())
        } else {
          continuation.resume(returning: "")
        }
      }
    }
  }
}

public final class TrayAttestModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TrayAttest")

    AsyncFunction("proof") { (requestId: String) async -> [String: String]? in
      await AttestStore.shared.proof(requestId)
    }
  }
}
