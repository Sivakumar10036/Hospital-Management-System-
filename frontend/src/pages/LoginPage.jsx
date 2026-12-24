import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Eye, EyeOff, MailCheck } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';

export default function LoginPage() {
  const { login, verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpStep, setOtpStep] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [otp, setOtp] = useState('');

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (result.requiresTwoFactor) {
        setTempToken(result.tempToken);
        setOtpStep(true);
        setInfo(result.message || 'A 6-digit verification code has been sent to your email.');
      } else {
        navigate(getDashboardPathForRole(result.user.role), { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const loggedInUser = await verifyOtp(tempToken, otp);
      navigate(getDashboardPathForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setInfo('');
    try {
      const res = await resendOtp(tempToken);
      setInfo(res.message || 'A new verification code has been sent to your email.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-brand">
          {otpStep ? <MailCheck size={28} /> : <Activity size={28} />}
          <div>
            <h1>{otpStep ? 'Email Verification' : 'MedCore HMS'}</h1>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {otpStep
                ? `Enter the 6-digit OTP sent to ${email}`
                : 'Sign in to your hospital portal'}
            </p>
          </div>
        </div>

        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={info} onClose={() => setInfo('')} />

        {!otpStep ? (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@hospital.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '0.6rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <div className="form-group">
              <label htmlFor="otp">6-Digit Verification Code</label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                style={{ letterSpacing: '0.35em', fontSize: '1.15rem', textAlign: 'center' }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={submitting || otp.length !== 6}
            >
              {submitting ? 'Verifying...' : 'Verify & Sign In'}
            </button>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: '0.9rem',
                fontSize: '0.84rem',
              }}
            >
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setOtpStep(false);
                  setOtp('');
                  setTempToken('');
                }}
              >
                Back to Login
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleResendOtp}>
                Resend OTP
              </button>
            </div>
          </form>
        )}

        <p
          style={{
            marginTop: '1.25rem',
            fontSize: '0.86rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          New patient? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
