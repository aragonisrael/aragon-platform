import Foundation
import UIKit
import Capacitor

enum VrOrientationLock {
    static var mask: UIInterfaceOrientationMask?
}

@objc(VrOrientationPlugin)
public class VrOrientationPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VrOrientationPlugin"
    public let jsName = "VrOrientation"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "lockLandscape", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lockPortrait", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlock", returnType: CAPPluginReturnPromise),
    ]

    @objc func lockLandscape(_ call: CAPPluginCall) {
        apply(mask: .landscape, call: call)
    }

    @objc func lockPortrait(_ call: CAPPluginCall) {
        apply(mask: .portrait, call: call)
    }

    @objc func unlock(_ call: CAPPluginCall) {
        apply(mask: nil, call: call)
    }

    private func apply(mask: UIInterfaceOrientationMask?, call: CAPPluginCall) {
        DispatchQueue.main.async {
            VrOrientationLock.mask = mask
            if #available(iOS 16.0, *) {
                let geometryMask = mask ?? .all
                if let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene {
                    windowScene.keyWindow?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
                    windowScene.requestGeometryUpdate(.iOS(interfaceOrientations: geometryMask)) { _ in
                        call.resolve()
                    }
                    return
                }
            } else {
                UIViewController.attemptRotationToDeviceOrientation()
            }
            call.resolve()
        }
    }
}
