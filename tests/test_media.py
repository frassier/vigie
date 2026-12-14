"""Media views (ROADMAP 1.5, SPEC §4.5): Range, download, ids not paths, auth."""

from __future__ import annotations

from datetime import timedelta
from urllib.parse import unquote

import pytest
from homeassistant.components.http.auth import async_sign_path

from custom_components.vigie.media import content_disposition, safe_path

from .conftest import put, sample_clip, setup

CLIP = "Reolink Video Doorbell_00_20261213120000_sonnette_visitor_person.mp4"
STILL = "Garage_00_20261213100001_cour_person.jpg"


@pytest.fixture
async def ids(hass, entry, media):
    put(media, CLIP, STILL)
    await setup(hass, entry)
    db = entry.runtime_data.store.db
    clip_id = db.conn.execute("SELECT id FROM files WHERE kind='clip'").fetchone()[0]
    still_id = db.conn.execute("SELECT id FROM files WHERE kind='still'").fetchone()[0]
    return {"clip": clip_id, "still": still_id, "size": sample_clip().stat().st_size}


async def test_range_requests(hass, ids, hass_client):
    c = await hass_client()
    url = f"/api/vigie/clip/{ids['clip']}"
    size = ids["size"]

    r = await c.get(url, headers={"Range": "bytes=0-1"})
    assert r.status == 206 and len(await r.read()) == 2
    assert r.headers["Content-Range"] == f"bytes 0-1/{size}"
    assert r.headers["Accept-Ranges"] == "bytes"
    assert r.headers["Content-Type"] == "video/mp4"
    assert r.headers["Cache-Control"] == "private, no-store"

    r = await c.get(url, headers={"Range": "bytes=100-"})
    assert r.status == 206 and len(await r.read()) == size - 100

    r = await c.get(url, headers={"Range": "bytes=-100"})
    assert r.status == 206 and len(await r.read()) == 100

    r = await c.get(url, headers={"Range": f"bytes={size + 10}-"})
    assert r.status == 416
    assert r.headers["Content-Range"] == f"bytes */{size}"

    r = await c.get(url)
    assert r.status == 200 and len(await r.read()) == size
    assert r.headers["ETag"] and r.headers["Last-Modified"]
    # If-Range: aiohttp honours the date form (the ETag form is ignored, which is harmless here:
    # recordings and cache copies never change once written).
    r = await c.get(url, headers={"Range": "bytes=0-9", "If-Range": r.headers["Last-Modified"]})
    assert r.status == 206
    r = await c.get(url, headers={"Range": "bytes=0-9",
                                  "If-Range": "Mon, 01 Jan 2001 00:00:00 GMT"})
    assert r.status == 200  # changed since: full body, not a stale range


async def test_download_has_content_disposition(hass, ids, hass_client):
    c = await hass_client()
    r = await c.get(f"/api/vigie/clip/{ids['clip']}?download=1")
    assert r.status == 200
    cd = r.headers["Content-Disposition"]
    assert cd.startswith("attachment;")
    assert unquote(cd.split("filename*=UTF-8''")[1]) == CLIP


def test_content_disposition_escapes():
    cd = content_disposition('Abri "de" jardin é.mp4')
    assert 'filename="Abri _de_ jardin _.mp4"' in cd
    assert "filename*=UTF-8''Abri%20%22de%22%20jardin%20%C3%A9.mp4" in cd


async def test_still(hass, ids, hass_client):
    c = await hass_client()
    r = await c.get(f"/api/vigie/still/{ids['still']}")
    assert r.status == 200 and r.headers["Content-Type"] == "image/jpeg"
    assert r.headers["Cache-Control"] == "private, max-age=3600"


async def test_kind_mismatch_and_unknown_ids(hass, ids, hass_client):
    c = await hass_client()
    for url in (f"/api/vigie/clip/{ids['still']}", f"/api/vigie/still/{ids['clip']}",
                "/api/vigie/clip/999999", "/api/vigie/clip/abc", "/api/vigie/poster/doesnotexist"):
        assert (await c.get(url)).status == 404, url
    # encoded traversal never reaches the view (aiohttp rejects it)
    assert (await c.get("/api/vigie/clip/1%2F..%2F..")).status in (400, 404)


async def test_db_name_escaping_the_folder_is_refused(hass, ids, hass_client, media):
    """Even a corrupted DB row can't make a view serve a file outside the media folder."""
    secret = media["root"] / "secret.mp4"
    secret.write_bytes(b"nope")
    db = hass.config_entries.async_entries("vigie")[0].runtime_data.store.db
    db.conn.execute("UPDATE files SET name='../secret.mp4' WHERE id=?", (ids["clip"],))
    c = await hass_client()
    assert (await c.get(f"/api/vigie/clip/{ids['clip']}")).status == 404


def test_safe_path(tmp_path):
    root = tmp_path / "m"
    root.mkdir()
    (root / "a.mp4").write_bytes(b"x")
    (tmp_path / "out.mp4").write_bytes(b"x")
    (root / "link.mp4").symlink_to(tmp_path / "out.mp4")
    assert safe_path(str(root), "a.mp4")
    for bad in ("../out.mp4", "link.mp4", "", ".", "..", "sub/a.mp4", "missing.mp4", "a\x00.mp4"):
        assert safe_path(str(root), bad) is None, bad


async def test_gone_file_404(hass, ids, hass_client, media, entry):
    (media["sorted"] / CLIP).unlink()
    await entry.runtime_data.indexer.async_full_scan()
    c = await hass_client()
    assert (await c.get(f"/api/vigie/clip/{ids['clip']}")).status == 404


async def test_auth_required_and_signed_links(hass, ids, hass_client_no_auth, hass_admin_user):
    c = await hass_client_no_auth()
    path = f"/api/vigie/clip/{ids['clip']}"
    assert (await c.get(path)).status == 401
    refresh = await hass.auth.async_create_refresh_token(hass_admin_user, "https://example.com/")
    signed = async_sign_path(hass, path, timedelta(minutes=5), refresh_token_id=refresh.id)
    r = await c.get(signed, headers={"Range": "bytes=0-1"})
    assert r.status == 206
    # a signature is bound to its path: it can't be reused for another file
    other = signed.replace(path, f"/api/vigie/still/{ids['still']}")
    assert (await c.get(other)).status == 401
    # revoking the session kills its links
    hass.auth.async_remove_refresh_token(refresh)
    assert (await c.get(signed)).status == 401
