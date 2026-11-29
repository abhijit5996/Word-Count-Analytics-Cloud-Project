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
    init-hdfs)
        user_dir="${HDFS_USER_DIR:-/user/abhijit}"
        input_dir="${HDFS_INPUT_DIR:-${user_dir}/wordcount/input}"
        output_dir="${HDFS_OUTPUT_DIR:-${user_dir}/wordcount/output}"
        user_name="${HDFS_USER_NAME:-abhijit}"

        hdfs dfs -mkdir -p /tmp/hadoop-yarn/staging
        hdfs dfs -chmod 1777 /tmp
        hdfs dfs -chmod 1777 /tmp/hadoop-yarn
        hdfs dfs -chmod 1777 /tmp/hadoop-yarn/staging
        hdfs dfs -mkdir -p "$user_dir"
        hdfs dfs -mkdir -p "$input_dir"
        hdfs dfs -mkdir -p "$output_dir"
        hdfs dfs -chown -R "${user_name}:supergroup" "$user_dir"
        ;;
    *)
        echo "Usage: $0 {namenode|datanode|secondarynamenode|resourcemanager|nodemanager|init-hdfs}" >&2
        exit 2
        ;;
esac
