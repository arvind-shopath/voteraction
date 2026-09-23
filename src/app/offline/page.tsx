'use client';

export default function OfflinePage() {
    return (
        <div style={{
            minHeight: '100vh', background: '#F1F5F9',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'sans-serif', padding: '20px'
        }}>
            <div style={{
                background: 'white', borderRadius: '20px', padding: '48px 40px',
                boxShadow: '0 20px 60px rgba(0,0,0,0.1)', textAlign: 'center', maxWidth: '400px'
            }}>
                <div style={{ fontSize: '64px', marginBottom: '20px' }}>📵</div>
                <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '8px', color: '#1E293B' }}>
                    इंटरनेट कनेक्शन नहीं
                </h2>
                <p style={{ color: '#64748B', fontSize: '14px', lineHeight: '1.6', marginBottom: '24px' }}>
                    पहले ऐप खुलने पर डेटा डाउनलोड किया गया हो तो ऑफलाइन भी काम करेगा।
                    कनेक्शन बहाल होने पर ऐप अपने आप चालू हो जाएगी।
                </p>
                <button
                    onClick={() => window.location.reload()}
                    style={{
                        padding: '12px 28px', borderRadius: '10px', border: 'none',
                        background: '#1D4ED8', color: 'white', fontSize: '15px',
                        fontWeight: 700, cursor: 'pointer'
                    }}
                >
                    🔄 पुनः प्रयास करें
                </button>
            </div>
        </div>
    );
}
