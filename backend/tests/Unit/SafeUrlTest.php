<?php

namespace Tests\Unit;

use App\Support\SafeUrl;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class SafeUrlTest extends TestCase
{
    public function test_rejects_non_http_schemes(): void
    {
        foreach (['file:///etc/passwd', 'javascript:alert(1)', 'ftp://example.com/x', 'gopher://example.com'] as $url) {
            $this->assertRejected($url);
        }
    }

    public function test_rejects_credentials_in_url(): void
    {
        $this->assertRejected('http://user:pass@example.com/');
    }

    public function test_rejects_localhost_and_internal_names(): void
    {
        foreach (['http://localhost/', 'http://foo.localhost/', 'http://metadata.google.internal/', 'http://printer.local/'] as $url) {
            $this->assertRejected($url);
        }
    }

    public function test_rejects_control_characters(): void
    {
        $this->assertRejected("http://example.com/\n.evil");
    }

    public function test_blocks_non_public_ip_literals(): void
    {
        $urls = [
            'http://127.0.0.1/',
            'http://127.1.2.3/',
            'http://10.0.0.1/',
            'http://172.16.0.1/',
            'http://192.168.1.1/',
            'http://169.254.169.254/latest/meta-data/',
            'http://100.64.0.1/',
            'http://0.0.0.0/',
            'http://[::1]/',
            'http://[::ffff:127.0.0.1]/',
            'http://[fe80::1]/',
            'http://[fc00::1]/',
        ];

        foreach ($urls as $url) {
            $this->assertRejected($url);
        }
    }

    public function test_allows_public_ip_literals(): void
    {
        SafeUrl::validate('https://8.8.8.8/');
        SafeUrl::validate('https://[2606:4700:4700::1111]/');

        $this->addToAssertionCount(2);
    }

    public function test_enforces_allowed_host_list(): void
    {
        SafeUrl::validate('https://pay.genius.ci/api/v1/merchant/payments', ['pay.genius.ci']);
        SafeUrl::validate('https://api.brevo.com/v3/smtp/email', ['brevo.com']);
        SafeUrl::validate('https://oauth2.googleapis.com/tokeninfo', ['oauth2.googleapis.com']);

        $this->assertRejected('https://evil.example/steal', ['pay.genius.ci']);
    }

    public function test_rejects_public_host_when_dns_resolution_is_disabled(): void
    {
        $this->assertRejected('https://example.com/', [], false);
    }

    private function assertRejected(string $url, array $allowedHosts = [], bool $resolveDns = true): void
    {
        try {
            SafeUrl::validate($url, $allowedHosts, $resolveDns);
        } catch (InvalidArgumentException) {
            $this->addToAssertionCount(1);

            return;
        }

        $this->fail('URL acceptée à tort : '.$url);
    }
}
