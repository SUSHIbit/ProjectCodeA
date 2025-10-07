import 'package:supabase_flutter/supabase_flutter.dart';

/// Service class for handling authentication operations
class AuthService {
  final SupabaseClient _supabase;

  AuthService(this._supabase);

  /// Sign up a new user with email and password
  /// Returns AuthResponse on success, throws AuthException on failure
  Future<AuthResponse> signUp({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _supabase.auth.signUp(
        email: email,
        password: password,
      );
      return response;
    } on AuthException {
      rethrow;
    } catch (e) {
      throw AuthException('Sign up failed: ${e.toString()}');
    }
  }

  /// Sign in an existing user with email and password
  /// Returns AuthResponse on success, throws AuthException on failure
  Future<AuthResponse> signIn({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _supabase.auth.signInWithPassword(
        email: email,
        password: password,
      );
      return response;
    } on AuthException {
      rethrow;
    } catch (e) {
      throw AuthException('Sign in failed: ${e.toString()}');
    }
  }

  /// Sign out the current user
  /// Throws AuthException on failure
  Future<void> signOut() async {
    try {
      await _supabase.auth.signOut();
    } on AuthException {
      rethrow;
    } catch (e) {
      throw AuthException('Sign out failed: ${e.toString()}');
    }
  }

  /// Get the current user session
  /// Returns Session if user is logged in, null otherwise
  Session? get currentSession => _supabase.auth.currentSession;

  /// Get the current user
  /// Returns User if logged in, null otherwise
  User? get currentUser => _supabase.auth.currentUser;

  /// Check if user is currently authenticated
  bool get isAuthenticated => currentUser != null;
}
