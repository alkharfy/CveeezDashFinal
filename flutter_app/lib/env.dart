import 'package:flutter/material.dart';

const bool isProduction = String.fromEnvironment('APP_ENV') == 'prod';

class EnvironmentBanner extends StatelessWidget {
  final Widget child;

  const EnvironmentBanner({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    if (isProduction) {
      return child;
    }
    return Stack(
      children: [
        child,
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          height: 50,
          child: Banner(
            message: 'DEV',
            location: BannerLocation.topStart,
            color: Colors.red,
          ),
        ),
      ],
    );
  }
}
