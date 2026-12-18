import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

export const APPLE_CARD_STYLE = {
    borderCurve: 'continuous',
    shadowColor: '#001428',
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
};

export const APPLE_HERO_STYLE = {
    borderCurve: 'continuous',
    shadowColor: '#001428',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
};

export const FLOATING_DOCK_STYLE = {
    borderCurve: 'continuous',
    shadowColor: '#001428',
    shadowOpacity: 0.14,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
};

export const CYAN_GLOW_STYLE = {
    borderCurve: 'continuous',
    shadowColor: '#0BB5F4',
    shadowOpacity: 0.28,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
};

export const GLASS_CARD_STYLE = APPLE_CARD_STYLE;
export const GLASS_HERO_STYLE = APPLE_HERO_STYLE;

/**
 * Soft RebyuIT #F6F8FC canvas with Figma's signature seamless radial Electric Cyan top aura glow.
 * Uses SVG RadialGradient so Android and iOS render a smooth blur-like falloff with zero hard circle edges.
 */
export function GlassBackdrop() {
    return (
        <View
            pointerEvents="none"
            accessible={false}
            style={[
                StyleSheet.absoluteFillObject,
                { zIndex: 0, overflow: 'hidden', backgroundColor: '#F6F8FC' },
            ]}
        >
            <Svg
                width="100%"
                height={320}
                viewBox="0 0 390 320"
                preserveAspectRatio="none"
                style={{ position: 'absolute', top: 0, left: 0, right: 0 }}
            >
                <Defs>
                    <RadialGradient
                        id="rebyuitTopAura"
                        cx="50%"
                        cy="0%"
                        rx="68%"
                        ry="88%"
                        fx="50%"
                        fy="0%"
                    >
                        <Stop offset="0%" stopColor="#0BB5F4" stopOpacity="0.44" />
                        <Stop offset="38%" stopColor="#8FE2FF" stopOpacity="0.30" />
                        <Stop offset="74%" stopColor="#D4F2FE" stopOpacity="0.12" />
                        <Stop offset="100%" stopColor="#F6F8FC" stopOpacity="0" />
                    </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="390" height="320" fill="url(#rebyuitTopAura)" />
            </Svg>
        </View>
    );
}
