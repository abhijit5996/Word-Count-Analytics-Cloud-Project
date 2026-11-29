#!/bin/sh
set -eu

role="${1:-}"

if [ "$role" = "namenode" ] && [ ! -f /hadoop/dfs/name/current/VERSION ]; then
    hdfs namenode -format -nonInteractive
fi

case "$role" in
    namenode)
        exec hdfs namenode
        ;;
    datanode)
        exec hdfs datanode
        ;;
    secondarynamenode)
        exec hdfs secondarynamenode
        ;;
    resourcemanager)
        exec yarn resourcemanager
        ;;
    nodemanager)
        exec yarn nodemanager
        ;;
    *)
        echo "Usage: $0 {namenode|datanode|secondarynamenode|resourcemanager|nodemanager}" >&2
        exit 2
        ;;
esac
