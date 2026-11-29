import asyncio

from app.services.hdfs_service import HDFSService


def test_upload_stops_when_target_directory_cannot_be_created(tmp_path, monkeypatch):
    local_path = tmp_path / "input.txt"
    local_path.write_text("test data", encoding="utf-8")
    service = HDFSService()

    async def fail_directory_creation(_):
        return False

    async def fail_if_exists_is_checked(_):
        raise AssertionError("HDFS upload must stop after directory creation fails")

    monkeypatch.setattr(service, "ensure_directory", fail_directory_creation)
    monkeypatch.setattr(service, "test_exists", fail_if_exists_is_checked)

    success, error = asyncio.run(
        service.upload_file(local_path, "/user/abhijit/wordcount/input/input.txt")
    )

    assert not success
    assert error == "Could not create HDFS target directory: /user/abhijit/wordcount/input"
