import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../config/app_config.dart';

class ApiException implements Exception {
  final String message;
  final int? statusCode;
  final Map<String, dynamic>? errors;
  final Map<String, dynamic>? data;
  ApiException(this.message, {this.statusCode, this.errors, this.data});
  @override
  String toString() => message;
}

class ApiClient {
  static const _tokenKey = 'auth_token';
  final Dio dio;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();

  ApiClient._(this.dio);

  factory ApiClient() {
    final dio = Dio(BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(seconds: 20),
      receiveTimeout: const Duration(seconds: 20),
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    ));
    final client = ApiClient._(dio);
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await client.getToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
    ));
    return client;
  }

  Future<String?> getToken() => _storage.read(key: _tokenKey);
  Future<void> setToken(String token) => _storage.write(key: _tokenKey, value: token);
  Future<void> clearToken() => _storage.delete(key: _tokenKey);

  Never _throw(DioException e) {
    final res = e.response;
    if (res != null) {
      if (res.statusCode == 401) {
        // session expirée/invalide : purge locale du token
        unawaited(clearToken());
      }
      final data = res.data is Map<String, dynamic> ? res.data as Map<String, dynamic> : <String, dynamic>{};
      String message = (data['message'] as String?) ?? 'Une erreur est survenue.';
      final errors = data['errors'] is Map<String, dynamic> ? data['errors'] as Map<String, dynamic> : null;
      if (errors != null && errors.isNotEmpty) {
        final first = errors.values.first;
        if (first is List && first.isNotEmpty) message = first.first.toString();
      }
      throw ApiException(message, statusCode: res.statusCode, errors: errors, data: data);
    }
    if (e.type == DioExceptionType.connectionTimeout || e.type == DioExceptionType.receiveTimeout) {
      throw ApiException('Délai dépassé. Vérifiez votre connexion.');
    }
    throw ApiException('Connexion impossible. Vérifiez votre réseau.');
  }

  Future<Response<T>> get<T>(String path, {Map<String, dynamic>? query, Options? options}) async {
    try { return await dio.get<T>(path, queryParameters: query, options: options); }
    on DioException catch (e) { _throw(e); }
  }

  Future<Response<T>> post<T>(String path, {dynamic data, Map<String, dynamic>? query, Options? options}) async {
    try { return await dio.post<T>(path, data: data, queryParameters: query, options: options); }
    on DioException catch (e) { _throw(e); }
  }

  Future<Response<T>> put<T>(String path, {dynamic data, Options? options}) async {
    try { return await dio.put<T>(path, data: data, options: options); }
    on DioException catch (e) { _throw(e); }
  }

  Future<Response<T>> patch<T>(String path, {dynamic data, Options? options}) async {
    try { return await dio.patch<T>(path, data: data, options: options); }
    on DioException catch (e) { _throw(e); }
  }

  Future<Response<T>> delete<T>(String path, {dynamic data, Options? options}) async {
    try { return await dio.delete<T>(path, data: data, options: options); }
    on DioException catch (e) { _throw(e); }
  }
}