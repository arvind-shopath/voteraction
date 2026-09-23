export default function RootLoading() {
    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: '3.5px',
                zIndex: 999999,
                pointerEvents: 'none',
                background: 'linear-gradient(90deg, #10B981 0%, #3B82F6 50%, #C2410C 100%)',
                boxShadow: '0 1px 8px rgba(37, 99, 235, 0.4)',
                animation: 'routeProgressBar 1.8s ease-in-out infinite'
            }}
        />
    );
}
