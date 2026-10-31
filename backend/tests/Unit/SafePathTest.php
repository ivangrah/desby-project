<?php

namespace Tests\Unit;

use App\Support\SafePath;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class SafePathTest extends TestCase
{
    public function test_normalizes_safe_relative_paths(): void
    {
        $this->assertSame('portfolios/a.jpg', SafePath::relative('portfolios/a.jpg'));
        $this->assertSame('portfolios/a.jpg', SafePath::relative('/portfolios/./a.jpg'));
        $this->assertSame('portfolios/a.jpg', SafePath::relative('portfolios\\a.jpg'));
    }

    public function test_rejects_traversal_and_git_paths(): void
    {
        foreach (['../.env', 'portfolios/../../.env', '.git/config', "a\0b"] as $path) {
            $this->assertRejected($path);
        }
    }

    public function test_extracts_storage_path_from_url(): void
    {
        $this->assertSame('portfolios/a.jpg', SafePath::storagePathFromUrl('http://localhost/storage/portfolios/a.jpg'));
        $this->assertNull(SafePath::storagePathFromUrl('https://example.com/avatars/a.jpg'));
        $this->assertNull(SafePath::storagePathFromUrl('not a url'));
        $this->assertRejectedUrl('http://localhost/storage/../.env');
    }

    public function test_sanitizes_download_filenames(): void
    {
        $this->assertSame('facture-12.pdf', SafePath::filename('facture-12.pdf'));
        $this->assertSame('passwd', SafePath::filename('..\\..\\etc\\passwd'));
        $this->assertSame('ab.pdf', SafePath::filename("a\r\nb.pdf"));
        $this->assertSame('ab.pdf', SafePath::filename('a"b.pdf'));
        $this->assertStringNotContainsString("\0", SafePath::filename("a\0b.pdf"));
        $this->assertSame('fichier', SafePath::filename(''));

        $long = SafePath::filename(str_repeat('a', 400).'.pdf');
        $this->assertLessThanOrEqual(150, strlen($long));
        $this->assertStringEndsWith('.pdf', $long);
    }

    public function test_assert_within_rejects_escape_and_accepts_inside(): void
    {
        $root = sys_get_temp_dir().'/desby-safe-path-'.bin2hex(random_bytes(4));
        mkdir($root, 0700, true);
        file_put_contents($root.'/ok.txt', 'ok');

        try {
            $this->assertSame(realpath($root.'/ok.txt'), SafePath::assertWithin($root, 'ok.txt'));

            try {
                SafePath::assertWithin($root, '../outside.txt');
                $this->fail('Chemin hors racine accepté à tort.');
            } catch (InvalidArgumentException) {
                $this->addToAssertionCount(1);
            }
        } finally {
            @unlink($root.'/ok.txt');
            @rmdir($root);
        }
    }

    public function test_sanitizes_log_text(): void
    {
        $this->assertSame('hello', SafePath::sanitizeLogText("\x1B[31mhello\x1B[0m"));
        $this->assertSame('abc', SafePath::sanitizeLogText("a\x00b\x07c"));
    }

    private function assertRejected(string $path): void
    {
        try {
            SafePath::relative($path);
        } catch (InvalidArgumentException) {
            $this->addToAssertionCount(1);

            return;
        }

        $this->fail('Chemin accepté à tort : '.$path);
    }

    private function assertRejectedUrl(string $url): void
    {
        try {
            SafePath::storagePathFromUrl($url);
        } catch (InvalidArgumentException) {
            $this->addToAssertionCount(1);

            return;
        }

        $this->fail('URL acceptée à tort : '.$url);
    }
}
